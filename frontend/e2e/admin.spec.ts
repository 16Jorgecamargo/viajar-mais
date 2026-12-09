import { expect, request, test, type APIRequestContext, type Page } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const API = `${process.env.E2E_BASE_URL ?? "http://localhost:3000"}/api/v1`;

async function apiSession(email: string): Promise<APIRequestContext> {
  const context = await request.newContext();
  const response = await context.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
  expect(response.ok(), `login de ${email}`).toBeTruthy();
  return context;
}

async function createPendingAccommodation(name: string): Promise<string> {
  const admin = await apiSession("admin@viajar.local");
  const categories = await (await admin.get(`${API}/admin/categories`, { params: { scope: "accommodation" } })).json();
  const destinations = await (await admin.get(`${API}/admin/destinations`, { params: { status: "published", pageSize: 1 } })).json();
  await admin.dispose();
  const categoryId: string = categories.data[0].id;
  const destinationId: string = destinations.data[0].id;

  const partner = await apiSession("hospedagem@viajar.local");
  const created = await partner.post(`${API}/partner/accommodations`, {
    data: {
      destinationId,
      categoryId,
      name,
      summary: "Pousada criada pelo teste de moderação do painel.",
      description: "Casa de madeira com varanda, café colonial e vista para o campo. Criada automaticamente pelo teste ponta a ponta.",
      address: "Estrada do Teste, 100",
    },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const accommodation = await created.json();
  const unit = await partner.post(`${API}/partner/accommodations/${accommodation.id}/units`, {
    data: { name: "Quarto duplo", capacity: 2, basePriceCents: 25000, quantity: 2 },
  });
  expect(unit.ok(), await unit.text()).toBeTruthy();
  const submitted = await partner.post(`${API}/partner/accommodations/${accommodation.id}/submit`);
  expect(submitted.ok(), await submitted.text()).toBeTruthy();
  await partner.dispose();
  return accommodation.id as string;
}

async function loginAsAdmin(page: Page) {
  await page.goto("/entrar?next=%2Fadmin");
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "E-mail" }).fill("admin@viajar.local");
  await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/admin");
}

test.describe("painel administrativo", () => {
  test("painel, moderação de anúncio pendente e registro na auditoria", async ({ page }, testInfo) => {
    const name = `Pousada Moderação ${testInfo.project.name} ${Date.now()}`;
    await createPendingAccommodation(name);

    await loginAsAdmin(page);
    await expect(page.getByRole("heading", { level: 1, name: "Painel da plataforma" })).toBeVisible();
    await expect(page.getByText("Receita simulada líquida", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Receita simulada por mês" })).toBeVisible();

    await page.goto(`/admin/anuncios?q=${encodeURIComponent(name)}`);
    await page.getByRole("button", { name: `Abrir ${name}` }).filter({ visible: true }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Quarto duplo")).toBeVisible();
    await sheet.getByRole("button", { name: "Aprovar anúncio" }).click();
    await page.getByRole("button", { name: "Aprovar e publicar" }).click();
    await expect(page.getByText(`${name} foi aprovado`)).toBeVisible();

    await page.goto("/admin/auditoria?entidade=accommodation&acao=accommodation.approve");
    const entry = page.getByText("Aprovou hospedagem").filter({ visible: true }).first();
    await expect(entry).toBeVisible();
    await page.getByRole("button", { name: /Ver detalhes/ }).filter({ visible: true }).first().click();
    await expect(page.getByRole("dialog").getByText("accommodation.approve")).toBeVisible();
  });
});
