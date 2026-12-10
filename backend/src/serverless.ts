import 'reflect-metadata';
import './serverless-env';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Request, Response } from 'express';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

type ExpressHandler = (request: Request, response: Response) => void;

const demoDatabase = resolve(__dirname, 'demo.sqlite');
let handlerPromise: Promise<ExpressHandler> | null = null;

function prepareDemoDatabase(): void {
  const target = process.env.DATABASE_PATH ?? '/tmp/viajar.sqlite';
  process.env.DATABASE_PATH = target;
  if (existsSync(target) || !existsSync(demoDatabase)) return;
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(demoDatabase, target);
}

async function createHandler(): Promise<ExpressHandler> {
  prepareDemoDatabase();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance() as ExpressHandler;
}

export default async function handler(request: Request, response: Response): Promise<void> {
  handlerPromise ??= createHandler();
  const express = await handlerPromise;
  express(request, response);
}
