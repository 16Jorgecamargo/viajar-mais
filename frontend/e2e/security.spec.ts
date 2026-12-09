import { expect, test, type Browser } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const TOURIST = "turista@viajar.local";

const hostileNextValues = [
  "https://evil.example/conta",
  "//evil.example/conta",
  "/\\evil.example/conta",
  "/\t/evil.example/conta",
  "/%2F%2Fevil.example",
  "javascript:alert(1)",
];

async function loginWithNext(browser: Browser, baseURL: string, next: string): Promise<string> {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  await page.getByRole("textbox", { name: "E-mail" }).fill(TOURIST);
  await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"), { timeout: 30_000 });
  await page.waitForLoadState("domcontentloaded");
  const finalUrl = page.url();
  await context.close();
  return finalUrl;
}

test.describe("segurança da sessão e do acesso", () => {
  test.skip(({ isMobile }) => isMobile, "Verificações de servidor independem da largura da tela");

  test("login ignora destinos externos em ?next=", async ({ browser, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:3000").origin;
    for (const next of hostileNextValues) {
      const finalUrl = await loginWithNext(browser, origin, next);
      expect(new URL(finalUrl).origin, `next=${JSON.stringify(next)}`).toBe(origin);
    }
    const safe = await loginWithNext(browser, origin, "/conta/favoritos");
    expect(new URL(safe).pathname).toBe("/conta/favoritos");
  });

  test("renovação de sessão lenta não apaga o login recém-feito", async ({ page, context }) => {
    await page.route("**/api/v1/auth/refresh", async (route) => {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      await route.fulfill({ response });
    });
    await page.goto("/entrar?next=%2Fconta");
    await page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/me"));
    await page.getByRole("textbox", { name: "E-mail" }).fill(TOURIST);
    await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL("**/conta", { timeout: 30_000 });
    await page.waitForTimeout(3_000);
    expect((await context.cookies()).some((cookie) => cookie.name === "vj_access")).toBe(true);
    await page.goto("/conta");
    await expect(page).toHaveURL(/\/conta$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Marina");
  });

  test("cookies de sessão são httpOnly e SameSite=Lax", async ({ page, context }) => {
    const response = await page.request.post("/api/v1/auth/login", { data: { email: TOURIST, password: PASSWORD } });
    expect(response.ok()).toBeTruthy();
    const cookies = await context.cookies();
    for (const name of ["vj_access", "vj_refresh"]) {
      const cookie = cookies.find((item) => item.name === name);
      expect(cookie, name).toBeDefined();
      expect(cookie?.httpOnly, `${name} httpOnly`).toBe(true);
      expect(cookie?.sameSite, `${name} sameSite`).toBe("Lax");
      expect(cookie?.path, `${name} path`).toBe("/");
    }
  });

  test("rotas protegidas exigem sessão e papel", async ({ playwright, baseURL }) => {
    const anonymous = await playwright.request.newContext({ baseURL });
    for (const path of ["/api/v1/reservations", "/api/v1/favorites", "/api/v1/notifications", "/api/v1/admin/users", "/api/v1/partner/accommodations"]) {
      expect((await anonymous.get(path)).status(), `${path} sem sessão`).toBe(401);
    }
    await anonymous.dispose();

    const tourist = await playwright.request.newContext({ baseURL });
    expect((await tourist.post("/api/v1/auth/login", { data: { email: TOURIST, password: PASSWORD } })).ok()).toBeTruthy();
    for (const path of ["/api/v1/admin/users", "/api/v1/admin/reports/reservations?from=2026-01-01&to=2026-12-31", "/api/v1/admin/audit-logs", "/api/v1/partner/reservations"]) {
      expect((await tourist.get(path)).status(), `${path} como turista`).toBe(403);
    }
    const unknownReservation = await tourist.get("/api/v1/reservations/VJ-ZZZZZZ");
    expect(unknownReservation.status()).toBe(404);
    await tourist.dispose();
  });

  test("páginas e API enviam cabeçalhos de proteção", async ({ request }) => {
    const page = await request.get("/explorar");
    expect(page.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(page.headers()["x-content-type-options"]).toBe("nosniff");
    const api = await request.get("/api/v1/health");
    expect(api.headers()["x-content-type-options"]).toBe("nosniff");
    expect(api.headers()["content-security-policy"]).toBeDefined();
  });
});
