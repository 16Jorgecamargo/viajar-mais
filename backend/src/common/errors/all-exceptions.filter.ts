import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { ApiErrorBody, ErrorCode } from '@viajar/contracts';
import { Response } from 'express';
import { ZodSerializationException, ZodValidationException } from 'nestjs-zod';
import { PinoLogger } from 'nestjs-pino';
import { QueryFailedError } from 'typeorm';
import { ZodError } from 'zod';
import { DomainException } from './domain.exception';

interface FieldIssue {
  field: string;
  message: string;
}

const statusCodes: Partial<Record<number, { code: ErrorCode; message: string }>> = {
  [HttpStatus.BAD_REQUEST]: { code: 'VALIDATION_FAILED', message: 'Requisição inválida.' },
  [HttpStatus.UNAUTHORIZED]: { code: 'UNAUTHENTICATED', message: 'Entre na sua conta para continuar.' },
  [HttpStatus.FORBIDDEN]: { code: 'FORBIDDEN', message: 'Você não tem permissão para esta ação.' },
  [HttpStatus.NOT_FOUND]: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
  [HttpStatus.CONFLICT]: { code: 'CONFLICT', message: 'Este registro entra em conflito com outro já existente.' },
  [HttpStatus.PAYLOAD_TOO_LARGE]: { code: 'UPLOAD_INVALID', message: 'O arquivo enviado passa do tamanho máximo de 5 MB.' },
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: { code: 'UPLOAD_INVALID', message: 'Formato de arquivo não aceito.' },
  [HttpStatus.TOO_MANY_REQUESTS]: { code: 'RATE_LIMITED', message: 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.' },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toErrorBody(exception);
    if (status >= 500) {
      this.logger.error({ err: exception }, 'Unhandled error');
    }
    response.status(status).json(body);
  }

  private toErrorBody(exception: unknown): { status: number; body: ApiErrorBody } {
    if (exception instanceof DomainException) {
      return {
        status: exception.getStatus(),
        body: { error: { code: exception.code, message: exception.message, details: exception.details } },
      };
    }
    if (exception instanceof ZodValidationException) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: {
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Confira os campos destacados.',
            details: this.zodIssues(exception.getZodError()),
          },
        },
      };
    }
    if (exception instanceof ZodSerializationException) {
      return this.internalError();
    }
    if (exception instanceof QueryFailedError) {
      const driverCode = (exception.driverError as { code?: string } | undefined)?.code ?? '';
      if (driverCode === 'SQLITE_CONSTRAINT_UNIQUE' || driverCode === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
        return {
          status: HttpStatus.CONFLICT,
          body: { error: { code: 'CONFLICT', message: 'Este registro já existe.' } },
        };
      }
      return this.internalError();
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const mapped = statusCodes[status];
      if (mapped) {
        return { status, body: { error: { code: mapped.code, message: mapped.message } } };
      }
      if (status < 500) {
        return { status, body: { error: { code: 'VALIDATION_FAILED', message: 'Requisição inválida.' } } };
      }
    }
    return this.internalError();
  }

  private internalError(): { status: number; body: ApiErrorBody } {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { error: { code: 'INTERNAL_ERROR', message: 'Algo deu errado do nosso lado. Tente de novo em instantes.' } },
    };
  }

  private zodIssues(error: unknown): FieldIssue[] {
    if (error instanceof ZodError) {
      return error.issues.map((issue) => ({ field: issue.path.map(String).join('.'), message: issue.message }));
    }
    return [];
  }
}
