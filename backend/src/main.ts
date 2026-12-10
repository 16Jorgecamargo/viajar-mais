import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';
import { configureApp } from './configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  const port = app.get(AppConfigService).get('PORT');
  const server = await app.listen(port);
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  app.get(Logger).log(`Viajar+ API ouvindo em http://localhost:${port}/api/v1 (docs em /api/docs)`);
}

void bootstrap();
