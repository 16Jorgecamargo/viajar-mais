import { expect, request, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { confirmRegistration } from "./mailbox";

const PASSWORD = "Viajar@2026";
const ADMIN_EMAIL = "admin@viajar.local";
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const API = `${BASE}/api/v1`;

const sidebar = [
  { label: "Painel", path: "/admin", heading: "Painel da plataforma" },
  { label: "Usuários", path: "/admin/usuarios", heading: "Usuários" },
  { label: "Parceiros", path: "/admin/parceiros", heading: "Solicitações de parceria" },
  { label: "Anúncios", path: "/admin/anuncios", heading: "Moderação de anúncios" },
  { label: "Destinos", path: "/admin/destinos", heading: "Destinos e regiões" },
  { label: "Categorias", path: "/admin/categorias", heading: "Categorias e comodidades" },
  { label: "Avaliações", path: "/admin/avaliacoes", heading: "Denúncias de avaliações" },
  { label: "Conteúdo", path: "/admin/conteudo", heading: "Conteúdo e campanhas" },
  { label: "Reservas", path: "/admin/reservas", heading: "Reservas" },
  { label: "Transações", path: "/admin/transacoes", heading: "Transações simuladas" },
  { label: "Relatórios", path: "/admin/relatorios", heading: "Relatórios" },
  { label: "Auditoria", path: "/admin/auditoria", heading: "Auditoria" },
];

function uniqueTag(prefix: string): string {
  return `${prefix} ${test.info().project.name} ${Date.now() % 1_000_000}`;
}

function isMobile(): boolean {
  return test.info().project.name === "mobile";
}

function visible(locator: Locator): Locator {
  return locator.filter({ visible: true }).first();
}

function randomCpf(): string {
  const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const check = (values: number[]) => {
    const sum = values.reduce((total, value, index) => total + value * (values.length + 1 - index), 0);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  digits.push(check(digits));
  digits.push(check(digits));
  return digits.join("");
}

async function loginContext(context: APIRequestContext, email: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await context.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
    if (response.ok()) return;
    if (response.status() !== 429) throw new Error(`login de ${email}: ${response.status()}`);
    await new Promise((resolve) => setTimeout(resolve, 62_000));
  }
  throw new Error(`limite de tentativas ao entrar como ${email}`);
}

async function apiSession(email: string): Promise<APIRequestContext> {
  const context = await request.newContext();
  await loginContext(context, email);
  return context;
}

async function registerUser(tag: string): Promise<{ context: APIRequestContext; name: string; email: string }> {
  const context = await request.newContext();
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = `botoes.admin.${stamp}@viajar.local`;
  const name = `${tag} ${stamp.slice(-5)}`;
  const response = await context.post(`${API}/auth/register`, {
    data: { name, email, phone: "(41) 99999-0000", password: PASSWORD, acceptTerms: true, marketingOptIn: false },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  await confirmRegistration(context, API, response, email);
  return { context, name, email };
}

async function createPartnerApplication(tag: string): Promise<string> {
  const user = await registerUser("Solicitante Botões");
  const tradeName = uniqueTag(tag);
  const response = await user.context.post(`${API}/partners/apply`, {
    data: { kind: "lodging", tradeName, document: randomCpf(), phone: "(41) 98888-0000", description: "Pousada criada pelo teste de botões do painel administrativo." },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  await user.context.dispose();
  return tradeName;
}

async function createPendingAccommodation(name: string) {
  const admin = await apiSession(ADMIN_EMAIL);
  const categories = await (await admin.get(`${API}/admin/categories`, { params: { scope: "accommodation" } })).json();
  const destinations = await (await admin.get(`${API}/admin/destinations`, { params: { status: "published", pageSize: 1 } })).json();
  await admin.dispose();
  const partner = await apiSession("hospedagem@viajar.local");
  const created = await partner.post(`${API}/partner/accommodations`, {
    data: {
      destinationId: destinations.data[0].id,
      categoryId: categories.data[0].id,
      name,
      summary: "Pousada criada pelo teste de botões do painel.",
      description: "Casa de madeira com varanda, café colonial e vista para o campo. Criada automaticamente pelo teste de botões.",
      address: "Estrada do Teste, 100",
    },
  });
  expect(created.ok(), await created.text()).toBeTruthy();
  const accommodation = await created.json();
  const unit = await partner.post(`${API}/partner/accommodations/${accommodation.id}/units`, { data: { name: "Quarto duplo", capacity: 2, basePriceCents: 25000, quantity: 2 } });
  expect(unit.ok(), await unit.text()).toBeTruthy();
  const submitted = await partner.post(`${API}/partner/accommodations/${accommodation.id}/submit`);
  expect(submitted.ok(), await submitted.text()).toBeTruthy();
  await partner.dispose();
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror ${error.message}`));
  page.on("response", (response) => {
    const url = response.url();
    if (response.status() >= 500 && url.includes("/api/v1/")) errors.push(`${response.status()} ${url}`);
    if (response.status() === 404 && !url.includes("/api/v1/") && response.request().resourceType() === "document") errors.push(`404 ${url}`);
  });
  return errors;
}

async function loginAsAdmin(page: Page, path = "/admin") {
  await loginContext(page.request, ADMIN_EMAIL);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function goToSection(page: Page, label: string, path: string) {
  if (isMobile()) {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Administração" });
    await sheet.getByRole("link", { name: new RegExp(`^${label}`) }).click();
    await expect(sheet).toBeHidden();
  } else {
    await page.locator("aside").getByRole("link", { name: new RegExp(`^${label}`) }).click();
  }
  await page.waitForURL((url) => url.pathname === path);
}

async function expectAdminShell(page: Page) {
  expect(new URL(page.url()).pathname.startsWith("/admin")).toBeTruthy();
  if (isMobile()) {
    await expect(page.getByRole("button", { name: "Abrir menu" })).toBeVisible();
  } else {
    await expect(page.locator("aside nav")).toHaveAttribute("aria-label", "Administração");
    await expect(page.locator("aside").getByRole("link", { name: /^Auditoria/ })).toBeVisible();
  }
  await expect(visible(page.getByRole("button", { name: /Menu da conta de Equipe Viajar\+/ }))).toBeVisible();
}

async function pickOption(page: Page, trigger: Locator, option: string) {
  await trigger.click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.describe("botões do painel administrativo", () => {
  test("entrada pela demonstração e navegação lateral sem sair da administração", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/entrar");
    await page.waitForLoadState("networkidle");
    const demo = page.getByRole("button", { name: /Entrar como Administração/ });
    if (await demo.count()) {
      await demo.click();
    } else {
      await page.getByRole("textbox", { name: "E-mail" }).fill(ADMIN_EMAIL);
      await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
    }
    await page.waitForURL((url) => url.pathname === "/admin");

    for (const item of sidebar) {
      await goToSection(page, item.label, item.path);
      await expect(page.getByRole("heading", { level: 1, name: item.heading })).toBeVisible();
      await expectAdminShell(page);
      if (!isMobile()) await expect(page.locator("aside [aria-current=page]")).toContainText(item.label);
    }

    await page.goto("/admin/usuarios");
    const bell = visible(page.getByRole("link", { name: /^Notificações/ }));
    await expect(bell).toHaveAttribute("href", "/admin/notificacoes");
    await bell.click();
    await page.waitForURL((url) => url.pathname === "/admin/notificacoes");
    await expect(page.getByRole("heading", { level: 1, name: "Notificações" })).toBeVisible();
    await expectAdminShell(page);
    await page.getByRole("tab", { name: /Não lidas/ }).click();
    await page.getByRole("tab", { name: /Todas/ }).click();
    await expectAdminShell(page);

    const accountMenu = visible(page.getByRole("button", { name: /Menu da conta de Equipe Viajar\+/ }));
    await accountMenu.click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem", { name: "Minhas viagens" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await accountMenu.click();
    await menu.getByRole("menuitem", { name: "Minhas viagens" }).click();
    await page.waitForURL((url) => url.pathname === "/conta");
    await visible(page.getByRole("button", { name: /Menu da conta de Equipe Viajar\+/ })).click();
    await page.getByRole("menu").getByRole("menuitem", { name: "Administração" }).click();
    await page.waitForURL((url) => url.pathname === "/admin");
    await expectAdminShell(page);

    if (isMobile()) {
      await page.getByRole("button", { name: "Abrir menu" }).click();
      const sheet = page.getByRole("dialog", { name: "Administração" });
      await expect(sheet).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await sheet.getByRole("button", { name: "Fechar" }).click();
      await expect(sheet).toBeHidden();
    }

    expect(errors).toEqual([]);
  });

  test("painel: atalhos dos cartões levam às listas certas", async ({ page }) => {
    const errors = watchErrors(page);
    await loginAsAdmin(page);
    for (const [label, path] of [
      ["Ver reservas", "/admin/reservas"],
      ["Gerenciar usuários", "/admin/usuarios"],
      ["Analisar solicitações", "/admin/parceiros"],
    ] as const) {
      await page.goto("/admin");
      await page.getByRole("link", { name: label }).click();
      await page.waitForURL((url) => url.pathname === path);
      await expectAdminShell(page);
    }
    expect(errors).toEqual([]);
  });

  test("usuários: busca, papéis, suspensão e reativação de uma conta nova", async ({ page }) => {
    const errors = watchErrors(page);
    const user = await registerUser("Conta Botões");
    await user.context.dispose();
    await loginAsAdmin(page, "/admin/usuarios");

    await page.getByPlaceholder("Nome ou e-mail").fill(user.email);
    await page.waitForURL(/q=/);
    const row = visible(page.locator("tr, li").filter({ hasText: user.email }));
    await expect(row).toBeVisible();

    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(1), "Ativo");
    await page.waitForURL(/situacao=active/);
    await expect(row).toBeVisible();
    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(1), "Todas");
    await page.waitForURL((url) => !url.search.includes("situacao"));

    const rolesButton = visible(page.getByRole("button", { name: `Editar papéis de ${user.name}` }));
    const dialog = page.getByRole("dialog", { name: "Editar papéis" });
    await rolesButton.click();
    await expect(dialog.getByRole("button", { name: "Salvar papéis" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await rolesButton.click();
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();

    await rolesButton.click();
    await dialog.getByRole("checkbox", { name: /Administrador/ }).click();
    await dialog.getByRole("button", { name: "Salvar papéis" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(`Papéis de ${user.name} atualizados.`)).toBeVisible();
    await expect(row).toContainText("Administrador");
    await rolesButton.click();
    await dialog.getByRole("checkbox", { name: /Administrador/ }).click();
    await dialog.getByRole("button", { name: "Salvar papéis" }).click();
    await expect(dialog).toBeHidden();
    await expect(row).not.toContainText("Administrador");

    await row.getByRole("button", { name: "Suspender" }).click();
    const confirm = page.getByRole("dialog", { name: "Suspender usuário" });
    await page.keyboard.press("Escape");
    await expect(confirm).toBeHidden();
    await row.getByRole("button", { name: "Suspender" }).click();
    await confirm.getByRole("textbox").fill("Teste automático de suspensão.");
    await confirm.getByRole("button", { name: "Suspender" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText(`${user.name} foi suspenso`)).toBeVisible();
    await expect(row).toContainText("Suspenso");

    await row.getByRole("button", { name: "Reativar" }).click();
    const reactivate = page.getByRole("dialog", { name: "Reativar usuário" });
    await reactivate.getByRole("button", { name: "Reativar" }).click();
    await expect(reactivate).toBeHidden();
    await expect(row).toContainText("Ativo");

    await visible(page.getByRole("button", { name: "Limpar filtros" })).click();
    await page.waitForURL((url) => url.search === "");
    await expectAdminShell(page);
    expect(errors).toEqual([]);
  });

  test("parceiros: abas, aprovação e recusa de solicitações novas", async ({ page }) => {
    const errors = watchErrors(page);
    const approveName = await createPartnerApplication("Aprovar Botões");
    const rejectName = await createPartnerApplication("Recusar Botões");
    await loginAsAdmin(page, "/admin/parceiros");

    for (const [tab, status] of [["Aprovadas", "approved"], ["Recusadas", "rejected"], ["Suspensas", "suspended"], ["Todas", "all"]] as const) {
      await page.getByRole("tab", { name: tab }).click();
      await page.waitForURL(new RegExp(`status=${status}`));
      await expect(page.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", "true");
    }
    await page.getByRole("tab", { name: "Pendentes" }).click();
    await page.waitForURL((url) => !url.search.includes("status"));
    await expect(visible(page.getByText("Recanto da Serra Hospedagem"))).toBeVisible();

    const opener = (name: string) =>
      isMobile() ? visible(page.getByRole("button").filter({ hasText: name })) : visible(page.getByRole("button", { name: `Abrir solicitação de ${name}` }));

    const sheet = page.getByRole("dialog", { name: approveName });
    await opener(approveName).click();
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await opener(approveName).click();
    await sheet.getByRole("button", { name: "Fechar" }).click();
    await expect(sheet).toBeHidden();

    await opener(approveName).click();
    await sheet.getByRole("button", { name: "Aprovar parceria" }).click();
    const approveDialog = page.getByRole("dialog", { name: `Aprovar ${approveName}?` });
    await approveDialog.getByRole("button", { name: "Voltar" }).click();
    await expect(approveDialog).toBeHidden();
    await sheet.getByRole("button", { name: "Aprovar parceria" }).click();
    await approveDialog.getByRole("button", { name: "Confirmar aprovação" }).click();
    await expect(page.getByText(`Parceria de ${approveName} aprovada.`, { exact: false })).toBeVisible();
    await expect(approveDialog).toBeHidden();
    await expect(sheet).toContainText("Aprovada");
    await sheet.getByRole("button", { name: "Fechar" }).click();
    await expect(sheet).toBeHidden();

    await opener(rejectName).click();
    const rejectSheet = page.getByRole("dialog", { name: rejectName });
    await rejectSheet.getByRole("button", { name: "Recusar" }).click();
    const rejectDialog = page.getByRole("dialog", { name: "Recusar solicitação" });
    await rejectDialog.getByRole("button", { name: "Recusar solicitação" }).click();
    await expect(rejectDialog).toContainText("Explique o motivo da recusa");
    await rejectDialog.getByRole("textbox").fill("Documento informado não confere com o nome comercial.");
    await rejectDialog.getByRole("button", { name: "Recusar solicitação" }).click();
    await expect(page.getByText(`Solicitação de ${rejectName} recusada.`, { exact: false })).toBeVisible();
    await expect(rejectDialog).toBeHidden();
    await expect(rejectSheet).toContainText("Recusada");
    await rejectSheet.getByRole("button", { name: "Fechar" }).click();
    await expect(rejectSheet).toBeHidden();

    await page.getByRole("tab", { name: "Recusadas" }).click();
    await expect(visible(page.getByText(rejectName))).toBeVisible();
    await page.getByRole("tab", { name: "Aprovadas" }).click();
    await expect(visible(page.getByText(approveName))).toBeVisible();
    await expectAdminShell(page);
    expect(errors).toEqual([]);
  });

  test("anúncios: filtros, aprovação, suspensão, reativação e recusa", async ({ page }) => {
    const errors = watchErrors(page);
    const approveName = uniqueTag("Pousada Botões Aprovar");
    const rejectName = uniqueTag("Pousada Botões Recusar");
    await createPendingAccommodation(approveName);
    await createPendingAccommodation(rejectName);
    await loginAsAdmin(page, "/admin/anuncios");

    const combos = page.getByRole("main").getByRole("combobox");
    await pickOption(page, combos.nth(0), "Publicado");
    await page.waitForURL(/status=published/);
    await pickOption(page, combos.nth(1), "Experiência");
    await page.waitForURL(/tipo=experience/);
    await visible(page.getByRole("button", { name: "Limpar filtros" })).click();
    await page.waitForURL((url) => url.search === "");
    await expect(combos.nth(0)).toContainText("Em análise");

    const open = async (name: string) => {
      await visible(page.getByRole("button", { name: `Abrir ${name}` })).click();
      const sheet = page.getByRole("dialog", { name });
      await expect(sheet).toBeVisible();
      return sheet;
    };

    await page.getByPlaceholder("Nome do anúncio ou parceiro").fill(approveName);
    await page.waitForURL(/q=/);
    let sheet = await open(approveName);
    await expect(sheet.getByText("Quarto duplo")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    sheet = await open(approveName);
    await sheet.getByRole("button", { name: "Aprovar anúncio" }).click();
    await page.getByRole("button", { name: "Aprovar e publicar" }).click();
    await expect(page.getByText(`${approveName} foi aprovado`)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.goto(`/admin/anuncios?status=published&q=${encodeURIComponent(approveName)}`);
    sheet = await open(approveName);
    await sheet.getByRole("button", { name: "Suspender anúncio" }).click();
    const suspend = page.getByRole("dialog", { name: "Suspender anúncio" });
    await suspend.getByRole("button", { name: "Suspender anúncio" }).click();
    await expect(suspend).toContainText("Escreva pelo menos 5 caracteres.");
    await suspend.getByRole("textbox").fill("Suspensão temporária do teste de botões.");
    await suspend.getByRole("button", { name: "Suspender anúncio" }).click();
    await expect(page.getByText(`${approveName} foi suspenso`)).toBeVisible();

    await page.goto(`/admin/anuncios?status=suspended&q=${encodeURIComponent(approveName)}`);
    sheet = await open(approveName);
    await expect(sheet.getByText("Motivo da suspensão:")).toBeVisible();
    await sheet.getByRole("button", { name: "Reativar anúncio" }).click();
    await page.getByRole("dialog", { name: "Reativar anúncio" }).getByRole("button", { name: "Reativar anúncio" }).click();
    await expect(page.getByText(`${approveName} voltou a ser publicado`)).toBeVisible();

    await page.goto(`/admin/anuncios?q=${encodeURIComponent(rejectName)}`);
    sheet = await open(rejectName);
    await sheet.getByRole("button", { name: "Recusar" }).click();
    const reject = page.getByRole("dialog", { name: "Recusar anúncio" });
    await reject.getByRole("textbox").fill("As fotos não mostram os quartos anunciados.");
    await reject.getByRole("button", { name: "Recusar anúncio" }).click();
    await expect(page.getByText(`${rejectName} foi recusado`)).toBeVisible();
    await expectAdminShell(page);
    expect(errors).toEqual([]);
  });

  test("destinos e categorias: filtros, criação, edição e exclusão", async ({ page }) => {
    const errors = watchErrors(page);
    const destinationName = uniqueTag("Destino Botões");
    const categoryName = uniqueTag("Categoria Botões");
    await loginAsAdmin(page, "/admin/destinos");

    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(0), "Litoral");
    await page.waitForURL(/regiao=/);
    await visible(page.getByRole("button", { name: "Limpar filtros" })).click();
    await page.waitForURL((url) => url.search === "");

    await page.getByRole("tab", { name: "Regiões" }).click();
    const editRegion = visible(page.getByRole("button", { name: /^Editar região/ }));
    await editRegion.click();
    const regionDialog = page.getByRole("dialog");
    await expect(regionDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(regionDialog).toBeHidden();
    await editRegion.click();
    await regionDialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(regionDialog).toBeHidden();
    await page.getByRole("tab", { name: "Destinos" }).click();

    await visible(page.getByRole("button", { name: "Novo destino" })).click();
    const create = page.getByRole("dialog");
    await page.keyboard.press("Escape");
    await expect(create).toBeHidden();
    await visible(page.getByRole("button", { name: "Novo destino" })).click();
    await create.getByLabel("Nome").fill(destinationName);
    await create.getByLabel("Município").fill("Curitiba");
    await create.getByRole("combobox").first().click();
    await page.getByRole("option").first().click();
    await create.getByRole("button", { name: /Criar/ }).click();
    await page.waitForURL(/\/admin\/destinos\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1, name: destinationName })).toBeVisible();
    await page.getByLabel("Resumo").fill("Resumo salvo pelo teste de botões do painel.");
    await page.getByRole("button", { name: /^Salvar/ }).click();
    await expect(page.getByText(`${destinationName} salvo.`)).toBeVisible();
    await expectAdminShell(page);

    await goToSection(page, "Categorias", "/admin/categorias");
    await page.getByRole("tab", { name: "Experiências" }).click();
    await page.waitForURL(/aba=experience/);
    await page.getByRole("tab", { name: "Destinos" }).click();
    await page.getByRole("main").getByRole("button", { name: /^Nova/ }).first().click();
    const dialog = page.getByRole("dialog");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("main").getByRole("button", { name: /^Nova/ }).first().click();
    await dialog.getByLabel("Nome").fill(categoryName);
    await dialog.getByRole("button", { name: "Criar" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(`“${categoryName}” criada.`)).toBeVisible();
    await visible(page.getByRole("button", { name: `Editar ${categoryName}` })).click();
    await dialog.getByLabel("Nome").fill(`${categoryName} B`);
    await dialog.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(dialog).toBeHidden();
    await visible(page.getByRole("button", { name: `Excluir ${categoryName} B` })).click();
    const confirm = page.getByRole("dialog", { name: "Excluir categoria" });
    await confirm.getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText(`“${categoryName} B” excluída.`)).toBeVisible();
    await expect(page.getByText(`${categoryName} B`).filter({ visible: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("conteúdo: novo artigo, publicação, volta a rascunho e exclusão", async ({ page }) => {
    const errors = watchErrors(page);
    const title = uniqueTag("Artigo Botões");
    await loginAsAdmin(page, "/admin/conteudo");

    await visible(page.getByRole("link", { name: "Novo artigo" })).click();
    await page.waitForURL(/\/admin\/conteudo\/artigos\/novo/);
    await page.getByPlaceholder("Ex.: Cataratas sem pressa").fill(title);
    await page.getByLabel(/Resumo/).first().fill("Resumo do artigo criado pelo teste de botões do painel administrativo.");
    const body = page.locator("main textarea:not([name=excerpt])").filter({ visible: true }).first();
    await body.fill("Primeiro parágrafo do artigo de teste.\n\n");
    for (const action of ["Negrito", "Itálico", "Título de seção", "Lista", "Citação"]) {
      await page.getByRole("button", { name: action, exact: true }).click();
    }
    await expect(body).toHaveValue(/\*\*_[\s\S]*## texto em destaque_\*\*/);
    if (isMobile()) {
      await page.getByRole("button", { name: "Pré-visualizar" }).click();
      await expect(page.getByRole("region", { name: "Pré-visualização" })).toBeVisible();
      await page.getByRole("button", { name: "Escrever" }).click();
    }
    await page.getByRole("button", { name: "Criar artigo" }).click();
    await page.waitForURL(/\/admin\/conteudo\/artigos\/[0-9a-f-]{36}/);
    await expect(page.getByText("Rascunho criado.")).toBeVisible();

    await page.getByRole("radio", { name: /Publicado/ }).click();
    await page.getByRole("button", { name: /^Salvar/ }).click();
    await expect(page.getByText("Artigo salvo e publicado no blog.")).toBeVisible();
    await page.getByRole("radio", { name: /Rascunho/ }).click();
    await page.getByRole("button", { name: /^Salvar/ }).click();
    await expect(page.getByText("Rascunho salvo.")).toBeVisible();

    await page.getByRole("main").getByRole("button", { name: /Excluir/ }).first().click();
    const confirm = page.getByRole("dialog");
    await page.keyboard.press("Escape");
    await expect(confirm).toBeHidden();
    await page.getByRole("main").getByRole("button", { name: /Excluir/ }).first().click();
    await confirm.getByRole("button", { name: /Excluir/ }).last().click();
    await page.waitForURL((url) => url.pathname === "/admin/conteudo");
    await expectAdminShell(page);

    for (const [tab, createLabel] of [["Promoções", "Nova promoção"], ["Cupons", "Novo cupom"], ["Benefícios", "Novo benefício"]] as const) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await expect(page.getByRole("tab", { name: tab, exact: true })).toHaveAttribute("aria-selected", "true");
      const createButton = page.getByRole("main").getByRole("button", { name: createLabel });
      await createButton.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
    await page.getByRole("tab", { name: "Resultados de cupons", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Resultados de cupons", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("LANCAMENTO15").filter({ visible: true }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("operação: reservas, transações, relatórios com CSV e auditoria", async ({ page }) => {
    const errors = watchErrors(page);
    await loginAsAdmin(page, "/admin/reservas");

    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(0), "Concluída");
    await page.waitForURL(/situacao=/);
    await visible(page.getByRole("button", { name: "Limpar filtros" })).click();
    await page.waitForURL((url) => url.search === "");
    const next = visible(page.getByRole("button", { name: "Próxima página" }));
    if (await next.count()) {
      await next.click();
      await page.waitForURL(/pagina=2/);
    }

    await goToSection(page, "Transações", "/admin/transacoes");
    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(0), "Cobrança");
    await page.waitForURL(/tipo=/);
    await visible(page.getByRole("button", { name: "Limpar filtros" })).click();
    await page.waitForURL((url) => url.search === "");

    await goToSection(page, "Relatórios", "/admin/relatorios");
    await page.getByRole("button", { name: "Últimos 30 dias" }).click();
    await expect(page.getByRole("button", { name: "Últimos 30 dias" })).toHaveAttribute("aria-pressed", "true");
    const reservationsDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar CSV" }).click();
    expect((await reservationsDownload).suggestedFilename()).toMatch(/\.csv$/);
    await page.getByRole("tab", { name: "Financeiro" }).click();
    await page.waitForURL(/relatorio=financeiro/);
    await page.getByRole("button", { name: "Este ano" }).click();
    const financialDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar CSV" }).click();
    expect((await financialDownload).suggestedFilename()).toMatch(/\.csv$/);

    await goToSection(page, "Auditoria", "/admin/auditoria");
    await pickOption(page, page.getByRole("main").getByRole("combobox").nth(1), "Usuário");
    await page.waitForURL(/entidade=/);
    const detail = isMobile() ? visible(page.getByRole("button", { name: /^Ver detalhes:/ })) : visible(page.getByRole("button", { name: /^Ver detalhes do registro/ }));
    await detail.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await detail.click();
    await sheet.getByRole("button", { name: "Fechar" }).click();
    await expect(sheet).toBeHidden();
    await expectAdminShell(page);
    expect(errors).toEqual([]);
  });
});
