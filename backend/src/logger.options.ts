import { RequestMethod } from '@nestjs/common';
import { Params } from 'nestjs-pino';
import { AppConfigService } from './config/app-config.service';

export const redactedPaths = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'req.body.password',
  'req.body.currentPassword',
  'req.body.newPassword',
  'req.body.token',
  'req.body.document',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.refreshToken',
  '*.accessToken',
];

export function buildLoggerOptions(config: AppConfigService): Params {
  const pretty = config.get('NODE_ENV') === 'development';
  return {
    forRoutes: [{ path: '{*path}', method: RequestMethod.ALL }],
    pinoHttp: {
      level: config.get('LOG_LEVEL'),
      redact: { paths: redactedPaths, censor: '[redacted]' },
      transport: pretty ? { target: 'pino-pretty', options: { singleLine: true, colorize: true } } : undefined,
      autoLogging: { ignore: (request) => request.url === '/api/v1/health' },
      customProps: () => ({ service: 'viajar-api' }),
    },
  };
}
