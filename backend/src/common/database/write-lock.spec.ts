import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { REQUEST_LOCK_LIMIT_MS, withWriteLock, writeLockMiddleware } from './write-lock';

function fakeRequest(method: string): Request {
  return { method, path: '/api/v1/test', originalUrl: '/api/v1/test' } as Request;
}

function fakeResponse(): Response & EventEmitter {
  return new EventEmitter() as Response & EventEmitter;
}

describe('writeLockMiddleware', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('libera a trava quando a resposta termina', async () => {
    const response = fakeResponse();
    const next: NextFunction = jest.fn();
    writeLockMiddleware(fakeRequest('POST'), response, next);
    await Promise.resolve();
    await Promise.resolve();
    expect(next).toHaveBeenCalled();
    const work = jest.fn().mockResolvedValue('ok');
    const queued = withWriteLock(work);
    await Promise.resolve();
    expect(work).not.toHaveBeenCalled();
    response.emit('finish');
    await expect(queued).resolves.toBe('ok');
  });

  it('libera a trava de uma requisição que nunca termina após o limite', async () => {
    const response = fakeResponse();
    writeLockMiddleware(fakeRequest('PATCH'), response, jest.fn());
    const work = jest.fn().mockResolvedValue('liberado');
    const queued = withWriteLock(work);
    await jest.advanceTimersByTimeAsync(REQUEST_LOCK_LIMIT_MS - 1);
    expect(work).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await expect(queued).resolves.toBe('liberado');
    expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining('PATCH /api/v1/test'));
  });

  it('não trava leituras', () => {
    const next: NextFunction = jest.fn();
    writeLockMiddleware(fakeRequest('GET'), fakeResponse(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
