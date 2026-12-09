import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@viajar/contracts';

export class DomainException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    readonly details?: unknown,
  ) {
    super({ error: { code, message, details } }, status);
    this.message = message;
  }
}

export const notFound = (message = 'Recurso não encontrado.') =>
  new DomainException('NOT_FOUND', message, HttpStatus.NOT_FOUND);
