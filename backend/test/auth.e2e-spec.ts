import request from 'supertest';
import { API, cookieValue, createTestApp, TestApp } from './test-app';

describe('Auth (e2e)', () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  const registration = {
    name: 'Marina Souza',
    email: 'Marina.Souza@Example.com',
    phone: '(41) 99876-1234',
    password: 'Senha123',
    acceptTerms: true,
  };

  it('registers a tourist, sets httpOnly session cookies and normalizes the e-mail', async () => {
    const response = await request(ctx.app.getHttpServer()).post(`${API}/auth/register`).send(registration).expect(201);
    expect(response.body.user).toMatchObject({
      name: 'Marina Souza',
      email: 'marina.souza@example.com',
      roles: ['tourist'],
      partner: null,
      avatarUrl: null,
    });
    expect(response.body.user.pushTopic).toMatch(/^vj-[a-f0-9]{24}$/);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    const access = cookies.find((cookie) => cookie.startsWith('vj_access='));
    const refresh = cookies.find((cookie) => cookie.startsWith('vj_refresh='));
    expect(access).toMatch(/HttpOnly/);
    expect(access).toMatch(/SameSite=Lax/);
    expect(access).toMatch(/Path=\//);
    expect(refresh).toMatch(/HttpOnly/);
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicated e-mail with 409 EMAIL_IN_USE', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({ ...registration, email: 'marina.souza@example.com' })
      .expect(409);
    expect(response.body.error.code).toBe('EMAIL_IN_USE');
    expect(response.body.error.message).toBe('Este e-mail já tem cadastro. Entre ou recupere a senha.');
  });

  it('rejects an invalid payload with 400 VALIDATION_FAILED and field details', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({ name: 'M', email: 'nao-e-email', password: 'curta' })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    const fields = (response.body.error.details as { field: string }[]).map((issue) => issue.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'phone', 'password', 'acceptTerms']));
  });

  it('logs in and returns the session user from /auth/me', async () => {
    const agent = await ctx.login('marina.souza@example.com', 'Senha123');
    const me = await agent.get(`${API}/auth/me`).expect(200);
    expect(me.body.user.email).toBe('marina.souza@example.com');
    expect(me.body.user.roles).toEqual(['tourist']);
  });

  it('rejects wrong credentials with 401 INVALID_CREDENTIALS', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'marina.souza@example.com', password: 'Errada123' })
      .expect(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('answers 401 UNAUTHENTICATED without a session', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/auth/me`).expect(401);
    expect(response.body).toEqual({
      error: { code: 'UNAUTHENTICATED', message: 'Entre na sua conta para continuar.' },
    });
  });

  it('rotates the refresh token and detects reuse of the old one', async () => {
    const login = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'marina.souza@example.com', password: 'Senha123' })
      .expect(200);
    const firstRefresh = cookieValue(login.headers['set-cookie'] as unknown as string[], 'vj_refresh');
    expect(firstRefresh).toBeDefined();

    const rotated = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', `vj_refresh=${firstRefresh}`)
      .expect(200);
    const secondRefresh = cookieValue(rotated.headers['set-cookie'] as unknown as string[], 'vj_refresh');
    expect(secondRefresh).toBeDefined();
    expect(secondRefresh).not.toBe(firstRefresh);
    expect(rotated.body.user.email).toBe('marina.souza@example.com');

    const reuse = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', `vj_refresh=${firstRefresh}`)
      .expect(401);
    expect(reuse.body.error.code).toBe('INVALID_TOKEN');

    await request(ctx.app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', `vj_refresh=${secondRefresh}`)
      .expect(401);
  });

  it('logs out, revoking the refresh token and clearing cookies', async () => {
    const agent = await ctx.login('marina.souza@example.com', 'Senha123');
    await agent.get(`${API}/auth/me`).expect(200);
    const logout = await agent.post(`${API}/auth/logout`).expect(204);
    const cleared = (logout.headers['set-cookie'] as unknown as string[]).join(';');
    expect(cleared).toContain('vj_access=;');
    expect(cleared).toContain('vj_refresh=;');
    await agent.get(`${API}/auth/me`).expect(401);
    await agent.post(`${API}/auth/refresh`).expect(401);
  });

  it('answers forgot-password with the same message for known and unknown e-mails', async () => {
    const known = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/forgot-password`)
      .send({ email: 'marina.souza@example.com' })
      .expect(200);
    const unknown = await request(ctx.app.getHttpServer())
      .post(`${API}/auth/forgot-password`)
      .send({ email: 'ninguem@example.com' })
      .expect(200);
    expect(known.body).toEqual(unknown.body);
  });

  it('changes the password and rejects the old one', async () => {
    const agent = await ctx.login('marina.souza@example.com', 'Senha123');
    await agent
      .patch(`${API}/auth/password`)
      .send({ currentPassword: 'Errada123', newPassword: 'NovaSenha456' })
      .expect(400);
    await agent
      .patch(`${API}/auth/password`)
      .send({ currentPassword: 'Senha123', newPassword: 'NovaSenha456' })
      .expect(200);
    await request(ctx.app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'marina.souza@example.com', password: 'Senha123' })
      .expect(401);
    await ctx.login('marina.souza@example.com', 'NovaSenha456');
  });

  it('serves the health check publicly', async () => {
    const response = await request(ctx.app.getHttpServer()).get(`${API}/health`).expect(200);
    expect(response.body.info.database.status).toBe('up');
  });
});
