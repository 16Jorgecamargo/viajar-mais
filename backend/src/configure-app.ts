import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { mkdirSync } from 'node:fs';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { AppConfigService } from './config/app-config.service';
import { ACCESS_COOKIE } from './common/http/cookies';
import { writeLockMiddleware } from './common/database/write-lock';

export function configureApp(app: NestExpressApplication): void {
  const config = app.get(AppConfigService);
  app.set('trust proxy', ['loopback', 'uniquelocal']);
  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
      contentSecurityPolicy: {
        directives: {
          'script-src': ["'self'", "'unsafe-inline'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:'],
        },
      },
    }),
  );
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '1mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '1mb' });
  app.use(writeLockMiddleware);
  app.setGlobalPrefix('api/v1');
  mkdirSync(config.uploadsPath, { recursive: true });
  app.useStaticAssets(config.uploadsPath, {
    prefix: '/uploads/',
    index: false,
    dotfiles: 'deny',
    setHeaders: (response) => {
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'");
    },
  });
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Viajar+ API')
      .setDescription('API REST do marketplace de turismo Viajar+ (Paraná). Sessão por cookies httpOnly.')
      .setVersion('1.0.0')
      .addCookieAuth(ACCESS_COOKIE, { type: 'apiKey', in: 'cookie', name: ACCESS_COOKIE }, ACCESS_COOKIE)
      .build(),
  );
  SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(document), {
    jsonDocumentUrl: 'api/docs-json',
    swaggerOptions: { withCredentials: true },
  });
  app.enableShutdownHooks();
}
