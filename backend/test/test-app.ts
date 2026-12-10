import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@viajar/contracts';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { seedAccessControl } from '../src/database/seeds/access.seed';
import { AuthRepository } from '../src/modules/auth/auth.repository';
import { PasswordHasher } from '../src/modules/auth/password-hasher.service';
import { generatePushTopic } from '../src/modules/auth/token.util';

export const API = '/api/v1';
export const DEFAULT_PASSWORD = 'Viajar@2026';

export interface TestApp {
  app: NestExpressApplication;
  dataSource: DataSource;
  createUser(email: string, roles: RoleCode[]): Promise<string>;
  agent(): ReturnType<typeof request.agent>;
  login(email: string, password?: string): Promise<ReturnType<typeof request.agent>>;
  close(): Promise<void>;
}

export async function createTestApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.init();
  const dataSource = app.get(DataSource);
  await seedAccessControl(dataSource.manager);
  const authRepository = app.get(AuthRepository);
  const hasher = app.get(PasswordHasher);

  const agent = () => request.agent(app.getHttpServer());

  return {
    app,
    dataSource,
    agent,
    async createUser(email, roles) {
      const passwordHash = await hasher.hash(DEFAULT_PASSWORD);
      const user = await authRepository.transaction((manager) =>
        authRepository.createUser(
          {
            email,
            name: 'Pessoa de Teste',
            phone: '(41) 99999-0000',
            passwordHash,
            pushTopic: generatePushTopic(),
            emailVerifiedAt: new Date(),
            marketingOptIn: false,
            acceptedTermsAt: new Date(),
            roles,
          },
          manager,
        ),
      );
      return user.id;
    },
    async login(email, password = DEFAULT_PASSWORD) {
      const session = agent();
      await session.post(`${API}/auth/login`).send({ email, password }).expect(200);
      return session;
    },
    close: () => app.close(),
  };
}

export function cookieValue(setCookie: string[] | string | undefined, name: string): string | undefined {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  const entry = list.find((cookie) => cookie.startsWith(`${name}=`));
  return entry?.split(';')[0].slice(name.length + 1);
}
