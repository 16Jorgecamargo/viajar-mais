import { AsyncLocalStorage } from 'node:async_hooks';
import { Logger } from '@nestjs/common';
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

export const REQUEST_LOCK_LIMIT_MS = 30_000;

const lockLogger = new Logger('WriteLock');

export function writeLockMiddleware(request: Request, response: Response, next: NextFunction): void {
  if (!needsWriteLock(request)) {
    next();
    return;
  }
  void withWriteLock(
    () =>
      new Promise<void>((resolve) => {
        const limit = setTimeout(() => {
          lockLogger.warn(`Trava de escrita liberada após ${REQUEST_LOCK_LIMIT_MS} ms: ${request.method} ${request.originalUrl}`);
          resolve();
        }, REQUEST_LOCK_LIMIT_MS);
        limit.unref();
        const release = () => {
          clearTimeout(limit);
          resolve();
        };
        response.once('finish', release);
        response.once('close', release);
        next();
      }),
  );
}
