import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';
import type { DataSource, EntityManager } from 'typeorm';

const lockHolder = new AsyncLocalStorage<true>();
let queueTail: Promise<void> = Promise.resolve();

export function withWriteLock<T>(work: () => Promise<T>): Promise<T> {
  if (lockHolder.getStore()) {
    return work();
  }
  const run = queueTail.then(() => lockHolder.run(true, work));
  queueTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function runLockedTransaction<T>(
  dataSource: DataSource,
  work: (manager: EntityManager) => Promise<T>,
): Promise<T> {
  return withWriteLock(() => dataSource.transaction(work));
}

const readOnlyMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
const mutatingReadPaths = ['/newsletter/confirm', '/newsletter/unsubscribe'];

function needsWriteLock(request: Request): boolean {
  if (!readOnlyMethods.has(request.method)) {
    return true;
  }
  return mutatingReadPaths.some((path) => request.path.includes(path));
}

export function writeLockMiddleware(request: Request, response: Response, next: NextFunction): void {
  if (!needsWriteLock(request)) {
    next();
    return;
  }
  void withWriteLock(
    () =>
      new Promise<void>((resolve) => {
        response.once('finish', resolve);
        response.once('close', resolve);
        next();
      }),
  );
}
