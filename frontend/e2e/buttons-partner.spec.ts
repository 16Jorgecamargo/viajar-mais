import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const PNG_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGP4/58BL2IYVTCqYFTBqIJBAgBpcD/Bs1dyRgAAAABJRU5ErkJggg==",
  "base64",
);
const PARTNER_AREA = /^\/parceiro(\/|$)/;
const DEV_NOISE = [/Fast Refresh/, /preloaded using link preload/, /webpack-hmr/, /Download the React DevTools/];

interface Watch {
  problems: string[];
}

function watch(page: Page): Watch {
  const state: Watch = { problems: [] };
  page.on("pageerror", (error) => state.problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (DEV_NOISE.some((pattern) => pattern.test(text))) return;
    if (/Failed to load resource: the server responded with a status of (409|422|400|401)/.test(text)) return;
    state.problems.push(`console: ${text.slice(0, 240)}`);
  });
  page.on("response", (response) => {
    const url = response.url();
    if (response.status() >= 500 || (response.status() === 404 && !url.includes("/api/"))) state.problems.push(`http ${response.status()} ${url}`);
  });
  return state;
}

async function apiLogin(page: Page, email: string) {
  const response = await page.request.post("/api/v1/auth/login", { data: { email, password: PASSWORD } });
  expect(response.ok(), `login ${email}`).toBeTruthy();
}

function isMobile(testInfo: TestInfo) {
  return testInfo.project.name === "mobile";
}

function pathOf(page: Page) {
  return new URL(page.url()).pathname;
}

async function expectPartnerShell(page: Page, userName: string, testInfo: TestInfo) {
  expect(pathOf(page)).toMatch(PARTNER_AREA);
  const avatar = page.getByRole("button", { name: `Menu da conta de ${userName}` }).filter({ visible: true });
  await expect(avatar).toHaveCount(1);
  if (isMobile(testInfo)) {
    await expect(page.getByRole("button", { name: "Abrir menu" })).toBeVisible();
  } else {
    await expect(page.getByRole("navigation", { name: "Área do parceiro" })).toBeVisible();
  }
}

async function sidebarHrefs(page: Page, testInfo: TestInfo): Promise<string[]> {
  if (!isMobile(testInfo)) {
    return page.getByRole("navigation", { name: "Área do parceiro" }).getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  }
  await page.getByRole("button", { name: "Abrir menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Área do parceiro" });
  await expect(sheet).toBeVisible();
  const hrefs = await sheet.getByRole("navigation").getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  return hrefs;
}

async function clickSidebar(page: Page, href: string, testInfo: TestInfo) {
  if (isMobile(testInfo)) {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Área do parceiro" });
    await sheet.locator(`nav a[href="${href}"]`).click();
    await expect(sheet).toBeHidden();
  } else {
    await page.getByRole("navigation", { name: "Área do parceiro" }).locator(`a[href="${href}"]`).click();
  }
  await page.waitForURL((url) => url.pathname === href);
}

async function openAvatarMenu(page: Page, userName: string) {
  await page.getByRole("button", { name: `Menu da conta de ${userName}` }).filter({ visible: true }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  return menu;
}

async function confirmDialog(page: Page, title: string | RegExp): Promise<Locator> {
  const dialog = page.getByRole("alertdialog", { name: title }).or(page.getByRole("dialog", { name: title }));
  await expect(dialog).toBeVisible();
  return dialog;
}

async function expectClosesWithEscape(page: Page, open: () => Promise<unknown>, dialog: Locator) {
  await open();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

test.describe("botões da área do parceiro", () => {
  test("conta de demonstração entra e a navegação, o sino e o menu mantêm o parceiro na área dele", async ({ page }, testInfo) => {
    const problems = watch(page);
    await page.goto("/entrar?next=/parceiro");
    await page.getByRole("button", { name: "Entrar como Hospedagem: Carlos Mendes" }).click();
    await page.waitForURL((url) => url.pathname === "/parceiro");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Carlos");
    await expectPartnerShell(page, "Carlos Mendes", testInfo);

    const hrefs = await sidebarHrefs(page, testInfo);
    expect(hrefs).toContain("/parceiro/hospedagens");
    expect(hrefs).toContain("/parceiro/disponibilidade");
    expect(hrefs).not.toContain("/parceiro/experiencias");
    expect(hrefs.every((href) => PARTNER_AREA.test(href))).toBeTruthy();
    for (const href of hrefs) {
      await clickSidebar(page, href, testInfo);
      await expect(page.locator("main h1").first()).toBeVisible();
      await expectPartnerShell(page, "Carlos Mendes", testInfo);
      expect(await sidebarHrefs(page, testInfo)).toEqual(hrefs);
    }

    await page.goto("/parceiro/reservas");
    await page.getByRole("link", { name: /Notificações/ }).filter({ visible: true }).first().click();
    await page.waitForURL((url) => url.pathname === "/parceiro/notificacoes");
    await expect(page.getByRole("heading", { name: "Notificações", level: 1 })).toBeVisible();
    await expectPartnerShell(page, "Carlos Mendes", testInfo);
    expect(await sidebarHrefs(page, testInfo)).toEqual(hrefs);

    await page.getByRole("tab", { name: /Não lidas/ }).click();
    await page.waitForURL(/filtro=nao-lidas/);
    await page.getByRole("tab", { name: /Todas/ }).click();
    await page.waitForURL((url) => !url.search.includes("filtro"));
    const markAll = page.getByRole("button", { name: "Marcar todas como lidas" });
    if (await markAll.isEnabled()) {
      await markAll.click();
      await expect(markAll).toBeDisabled();
    }

    const menu = await openAvatarMenu(page, "Carlos Mendes");
    const labels = (await menu.getByRole("menuitem").allTextContents()).map((label) => label.trim());
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    const stayLabels = labels.filter((label) => !/^(Sair|Saindo…|Minhas viagens|Administração)$/.test(label));
    expect(stayLabels.length).toBeGreaterThan(0);
    for (const label of stayLabels) {
      const opened = await openAvatarMenu(page, "Carlos Mendes");
      await opened.getByRole("menuitem", { name: label, exact: true }).click();
      await page.waitForLoadState("domcontentloaded");
      await expect(page.locator("main h1").first()).toBeVisible();
      await expectPartnerShell(page, "Carlos Mendes", testInfo);
    }

    await page.goto("/parceiro");
    for (const link of await page.locator("main a[href]").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) {
      expect(link).toMatch(PARTNER_AREA);
    }
    await page.locator('main a[href^="/parceiro/reservas"]').first().click();
    await page.waitForURL(/\/parceiro\/reservas/);
    await expectPartnerShell(page, "Carlos Mendes", testInfo);
    expect(problems.problems).toEqual([]);
  });

  test("hospedagem: filtros, cadastro, acomodações, calendário, fotos, envio e exclusão", async ({ page }, testInfo) => {
    const problems = watch(page);
    await apiLogin(page, "hospedagem@viajar.local");
    const name = `Pousada Botões ${testInfo.project.name} ${Date.now()}`;

    await page.goto("/parceiro/hospedagens");
    for (const label of ["Rascunhos", "Em análise", "Publicados", "Recusados", "Suspensos", "Todos"]) {
      await page.getByRole("tab", { name: label }).click();
      await expect(page.getByRole("tab", { name: label })).toHaveAttribute("aria-selected", "true");
      expect(pathOf(page)).toBe("/parceiro/hospedagens");
    }
    const nextPage = page.getByRole("button", { name: /Próxima/ });
    if (await nextPage.count()) {
      await nextPage.first().click();
      await page.waitForURL(/pagina=2/);
      await page.getByRole("button", { name: "Página anterior" }).first().click();
      await page.waitForURL((url) => !url.search.includes("pagina"));
    }

    await page.getByRole("link", { name: "Nova hospedagem" }).first().click();
    await page.waitForURL((url) => url.pathname === "/parceiro/hospedagens/novo");
    await page.getByRole("button", { name: "Criar rascunho" }).click();
    await expect(page.getByText("Informe o nome do estabelecimento")).toBeVisible();
    await expect(page.getByText("Escolha um destino da lista")).toBeVisible();
    await page.getByRole("textbox", { name: "Nome do estabelecimento" }).fill(name);
    const destination = page.getByRole("combobox", { name: "Destino" });
    await destination.click();
    await destination.fill("Vila Velha");
    await page.getByRole("option", { name: /Vila Velha/ }).first().click();
    await page.getByRole("combobox", { name: "Tipo de hospedagem" }).click();
    await page.getByRole("option", { name: "Pousada", exact: true }).click();
    await page.getByRole("textbox", { name: "Endereço" }).fill("Rodovia do Café, km 14, Ponta Grossa");
    await page.getByRole("textbox", { name: "Resumo" }).fill("Pousada de teste com vista para os arenitos");
    await page.getByRole("textbox", { name: "Descrição completa" }).fill("Pousada criada pelo teste de botões, com quartos amplos, café colonial e trilha até o mirante.");
    await page.getByRole("button", { name: "Criar rascunho" }).click();
    await page.waitForURL(/\/parceiro\/hospedagens\/[0-9a-f-]+\/acomodacoes$/);
    const listingPath = pathOf(page).replace(/\/acomodacoes$/, "");

    const unitDialog = page.getByRole("dialog", { name: "Nova acomodação" });
    const addUnit = page.getByRole("button", { name: "Adicionar acomodação" }).first();
    await expectClosesWithEscape(page, () => addUnit.click(), unitDialog);
    await addUnit.click();
    await unitDialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(unitDialog).toBeHidden();
    await addUnit.click();
    await unitDialog.getByRole("button", { name: "Adicionar acomodação" }).click();
    await expect(unitDialog.getByText("Informe o nome da acomodação")).toBeVisible();
    await unitDialog.getByRole("textbox", { name: "Nome da acomodação" }).fill("Suíte Botões");
    await unitDialog.getByRole("spinbutton", { name: "Capacidade de hóspedes" }).fill("2");
    await unitDialog.getByRole("spinbutton", { name: "Unidades iguais" }).fill("2");
    await unitDialog.getByRole("textbox", { name: "Diária base" }).fill("25000");
    await unitDialog.getByRole("button", { name: "Adicionar acomodação" }).click();
    await expect(page.getByText("Suíte Botões adicionada.")).toBeVisible();
    await expect(unitDialog).toBeHidden();

    await page.getByRole("button", { name: "Editar Suíte Botões" }).filter({ visible: true }).click();
    const editDialog = page.getByRole("dialog", { name: "Editar Suíte Botões" });
    await editDialog.getByRole("textbox", { name: "Nome da acomodação" }).fill("Suíte Varanda");
    await editDialog.locator("button[type=submit]").click();
    await expect(editDialog).toBeHidden();
    await expect(page.getByText("Suíte Varanda", { exact: true }).filter({ visible: true })).toBeVisible();

    const saleSwitch = page.getByRole("switch").filter({ visible: true }).first();
    await saleSwitch.click();
    await expect(page.getByText("Suíte Varanda saiu da venda.")).toBeVisible();
    await saleSwitch.click();
    await expect(page.getByText("Suíte Varanda voltou para a venda.")).toBeVisible();

    await addUnit.click();
    await unitDialog.getByRole("textbox", { name: "Nome da acomodação" }).fill("Chalé temporário");
    await unitDialog.getByRole("spinbutton", { name: "Capacidade de hóspedes" }).fill("2");
    await unitDialog.getByRole("spinbutton", { name: "Unidades iguais" }).fill("1");
    await unitDialog.getByRole("textbox", { name: "Diária base" }).fill("15000");
    await unitDialog.getByRole("button", { name: "Adicionar acomodação" }).click();
    await expect(unitDialog).toBeHidden();
    const removeUnit = page.getByRole("button", { name: "Excluir Chalé temporário" }).filter({ visible: true });
    const removeDialog = page.getByRole("alertdialog", { name: "Excluir Chalé temporário?" }).or(page.getByRole("dialog", { name: "Excluir Chalé temporário?" }));
    await expectClosesWithEscape(page, () => removeUnit.click(), removeDialog);
    await removeUnit.click();
    await removeDialog.getByRole("button", { name: "Excluir acomodação" }).click();
    await expect(removeDialog).toBeHidden();
    await expect(page.getByText("Chalé temporário", { exact: true }).filter({ visible: true })).toHaveCount(0);

    await page.locator('main a[href*="/parceiro/disponibilidade?hospedagem="]').first().click();
    await page.waitForURL(/\/parceiro\/disponibilidade\?hospedagem=/);
    await page.getByRole("button", { name: "Próximo mês" }).click();
    await page.waitForURL(/mes=/);
    const days = page.locator('button[role="gridcell"]:not([disabled])');
    await expect(days.first()).toBeVisible();
    await days.nth(2).click();
    await days.nth(4).click();
    const rangePanel = page.getByRole("region", { name: "Alterar período selecionado" });
    await expect(rangePanel).toBeVisible();
    await expect(rangePanel.getByRole("button", { name: "Aplicar" })).toBeDisabled();
    await rangePanel.locator("#range-price").fill("30000");
    await rangePanel.getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByText(/Diária especial aplicada: 3 dias atualizados/)).toBeVisible();
    await rangePanel.getByRole("button", { name: "Fechar para novas reservas" }).click();
    await expect(page.getByText(/Datas fechadas: 3 dias atualizados/)).toBeVisible();
    await rangePanel.getByRole("button", { name: "Reabrir datas" }).click();
    await expect(page.getByText(/Datas reabertas: 3 dias atualizados/)).toBeVisible();
    await rangePanel.getByRole("button", { name: /Voltar à diária base/ }).click();
    await expect(page.getByText(/Diária base restaurada: 3 dias atualizados/)).toBeVisible();
    await rangePanel.getByRole("button", { name: "Limpar seleção" }).click();
    await expect(rangePanel).toBeHidden();
    await page.getByRole("button", { name: "Mês anterior" }).click();
    await page.locator("#availability-unit").click();
    await expect(page.getByRole("option", { name: /Suíte Varanda/ })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(pathOf(page)).toBe("/parceiro/disponibilidade");

    await page.goto(listingPath);
    const sections = page.getByRole("navigation", { name: "Seções da hospedagem" });
    await sections.getByRole("link", { name: /Comodidades/ }).click();
    await page.waitForURL(/aba=comodidades/);
    const amenities = page.locator('button[role="checkbox"]');
    await amenities.first().click();
    await expect(amenities.first()).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: /Salvar comodidades/ }).click();
    await expect(page.getByText("Comodidades salvas.")).toBeVisible();

    await sections.getByRole("link", { name: /Fotos/ }).click();
    await page.waitForURL(/aba=fotos/);
    await page.locator('input[type="file"]').setInputFiles({ name: "fachada.png", mimeType: "image/png", buffer: PNG_PIXEL });
    await expect(page.getByRole("button", { name: "Excluir foto 1" })).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: "quarto.png", mimeType: "image/png", buffer: PNG_PIXEL });
    await expect(page.getByRole("button", { name: "Excluir foto 2" })).toBeVisible();
    await page.getByRole("button", { name: "Usar foto 2 como capa" }).click();
    await expect(page.getByText("Nova foto de capa definida.")).toBeVisible();
    const deletePhoto = page.getByRole("button", { name: "Excluir foto 2" });
    const photoDialog = page.getByRole("alertdialog", { name: "Excluir esta foto?" }).or(page.getByRole("dialog", { name: "Excluir esta foto?" }));
    await expectClosesWithEscape(page, () => deletePhoto.click(), photoDialog);
    await deletePhoto.click();
    await photoDialog.getByRole("button", { name: "Excluir foto" }).click();
    await expect(page.getByText("Foto excluída.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Excluir foto 2" })).toHaveCount(0);

    await sections.getByRole("link", { name: /Dados/ }).click();
    await page.waitForURL((url) => url.pathname === listingPath && !url.search.includes("aba"));
    const statusPanel = page.getByRole("complementary", { name: "Situação do anúncio" });
    const submitButton = statusPanel.getByRole("button", { name: "Enviar para análise" });
    const submitDialog = page.getByRole("alertdialog", { name: "Enviar para análise?" }).or(page.getByRole("dialog", { name: "Enviar para análise?" }));
    await expectClosesWithEscape(page, () => submitButton.click(), submitDialog);
    await submitButton.click();
    await submitDialog.getByRole("button", { name: "Enviar para análise" }).click();
    await expect(page.getByText("Anúncio enviado para análise.")).toBeVisible();
    await expect(statusPanel.getByText("Em análise pela equipe Viajar+")).toBeVisible();

    await statusPanel.getByRole("button", { name: "Excluir anúncio" }).click();
    const deleteDialog = await confirmDialog(page, `Excluir ${name}?`);
    await deleteDialog.getByRole("button", { name: "Voltar" }).click();
    await expect(deleteDialog).toBeHidden();
    await statusPanel.getByRole("button", { name: "Excluir anúncio" }).click();
    await deleteDialog.getByRole("button", { name: "Excluir anúncio" }).click();
    await page.waitForURL((url) => url.pathname === "/parceiro/hospedagens");
    await expect(page.getByText("Anúncio excluído.")).toBeVisible();
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    expect(problems.problems).toEqual([]);
  });

  test("experiências: cadastro, sessões avulsas e em lote, edição, cancelamento e exclusão", async ({ page }, testInfo) => {
    const problems = watch(page);
    await apiLogin(page, "experiencias@viajar.local");
    const name = `Trilha Botões ${testInfo.project.name} ${Date.now()}`;

    await page.goto("/parceiro/experiencias");
    for (const label of ["Rascunhos", "Publicados", "Todos"]) {
      await page.getByRole("tab", { name: label }).click();
      await expect(page.getByRole("tab", { name: label })).toHaveAttribute("aria-selected", "true");
    }
    await page.getByRole("link", { name: "Nova experiência" }).first().click();
    await page.waitForURL((url) => url.pathname === "/parceiro/experiencias/novo");
    const form = page.locator('form[aria-label="Dados da experiência"]');
    await form.locator("button[type=submit]").click();
    await expect(page.getByText("Informe o nome da experiência")).toBeVisible();
    await page.getByRole("textbox", { name: "Nome da experiência" }).fill(name);
    const destination = page.getByRole("combobox", { name: "Destino" });
    await destination.click();
    await destination.fill("Vila Velha");
    await page.getByRole("option", { name: /Vila Velha/ }).first().click();
    await page.getByRole("combobox", { name: "Categoria" }).click();
    await page.getByRole("option").first().click();
    await page.getByRole("textbox", { name: "Ponto de encontro" }).fill("Portaria do parque, ao lado da bilheteria");
    await page.getByRole("textbox", { name: "Resumo" }).fill("Trilha guiada de teste pelos arenitos");
    await page.getByRole("textbox", { name: "Descrição completa" }).fill("Experiência criada pelo teste de botões, com guia local, paradas para fotos e lanche ao final.");
    await page.getByRole("textbox", { name: "Preço por pessoa" }).fill("12000");
    await page.getByRole("spinbutton", { name: "Duração em minutos" }).fill("120");
    await page.getByRole("spinbutton", { name: "Capacidade máxima por sessão" }).fill("10");
    await form.locator("button[type=submit]").click();
    await page.waitForURL(/\/parceiro\/experiencias\/[0-9a-f-]+\?aba=fotos/);
    const experiencePath = pathOf(page);

    await page.locator('input[type="file"]').setInputFiles({ name: "trilha.png", mimeType: "image/png", buffer: PNG_PIXEL });
    await expect(page.getByText("Capa", { exact: true })).toBeVisible();

    const sections = page.getByRole("navigation", { name: "Seções da experiência" });
    await sections.getByRole("link", { name: /Dados/ }).click();
    await page.waitForURL((url) => url.pathname === experiencePath && !url.search.includes("aba"));
    await page.getByRole("textbox", { name: "Resumo" }).fill("Trilha guiada de teste pelos arenitos, revisada");
    await form.locator("button[type=submit]").click();
    await expect(page.getByText("Dados da experiência salvos.")).toBeVisible();

    await sections.getByRole("link", { name: /Sessões/ }).click();
    await page.waitForURL((url) => url.pathname === `${experiencePath}/sessoes`);
    await expect(page.getByRole("heading", { name: "Sessões e participantes", level: 1 })).toBeVisible();
    for (const label of ["Canceladas", "Todas", "Abertas"]) await page.getByRole("tab", { name: label }).click();
    await page.getByRole("button", { name: "Próximo mês" }).click();
    await page.waitForURL(/mes=/);
    await page.getByRole("button", { name: "Mês anterior" }).click();

    const singleDialog = page.getByRole("dialog", { name: "Nova sessão" });
    const newSession = page.getByRole("button", { name: "Nova sessão", exact: true });
    await expectClosesWithEscape(page, () => newSession.click(), singleDialog);
    await newSession.click();
    await singleDialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(singleDialog).toBeHidden();
    await newSession.click();
    await singleDialog.getByLabel("Horário de início").fill("07:45");
    await singleDialog.getByRole("button", { name: "Criar sessão" }).click();
    await expect(page.getByText(/Sessão criada para .* às 07:45/)).toBeVisible();
    await expect(singleDialog).toBeHidden();

    const bulkDialog = page.getByRole("dialog", { name: "Criar várias sessões" });
    const bulkButton = page.getByRole("button", { name: "Criar várias", exact: true });
    await expectClosesWithEscape(page, () => bulkButton.click(), bulkDialog);
    await bulkButton.click();
    await bulkDialog.getByRole("button", { name: "Criar sessões" }).click();
    await expect(page.getByText(/sess(ão criada|ões criadas)/).first()).toBeVisible();
    await expect(bulkDialog).toBeHidden();

    await page.getByRole("tab", { name: "Todas" }).click();
    await page.getByRole("button", { name: /Editar sessão das/ }).first().click();
    const editDialog = page.getByRole("dialog").filter({ has: page.locator('form[aria-label="Editar sessão"]') });
    await editDialog.getByLabel("Vagas").fill("8");
    await editDialog.locator("button[type=submit]").click();
    await expect(page.getByText("Sessão atualizada.")).toBeVisible();
    await expect(editDialog).toBeHidden();

    const participants = page.getByRole("dialog").filter({ hasText: "Lista de participantes" });
    await expectClosesWithEscape(page, () => page.getByRole("button", { name: /Participantes da sessão das/ }).first().click(), participants);
    await page.getByRole("button", { name: /Participantes da sessão das/ }).first().click();
    await expect(participants.getByText("Ninguém reservou ainda")).toBeVisible();
    await expect(participants.getByRole("button", { name: "Imprimir lista" })).toBeDisabled();
    await participants.getByRole("button", { name: "Fechar" }).click();
    await expect(participants).toBeHidden();

    const cancelSession = page.getByRole("button", { name: /Cancelar sessão das/ }).first();
    const cancelDialog = page.getByRole("alertdialog", { name: "Cancelar esta sessão?" }).or(page.getByRole("dialog", { name: "Cancelar esta sessão?" }));
    await expectClosesWithEscape(page, () => cancelSession.click(), cancelDialog);
    await cancelSession.click();
    await cancelDialog.getByRole("button", { name: "Cancelar sessão" }).click();
    await expect(page.getByText("Sessão cancelada.")).toBeVisible();
    await expect(cancelDialog).toBeHidden();

    await page.goto(experiencePath);
    const statusPanel = page.getByRole("complementary", { name: "Situação do anúncio" });
    await statusPanel.getByRole("button", { name: "Excluir anúncio" }).click();
    const deleteDialog = await confirmDialog(page, `Excluir ${name}?`);
    await deleteDialog.getByRole("button", { name: "Excluir anúncio" }).click();
    await page.waitForURL((url) => url.pathname === "/parceiro/experiencias");
    await expect(page.getByText("Anúncio excluído.")).toBeVisible();
    expect(problems.problems).toEqual([]);
  });

  test("sessão com participante: lista, impressão, bloqueio do cancelamento e cancelamento da reserva com motivo", async ({ page, playwright }, testInfo) => {
    const problems = watch(page);
    await apiLogin(page, "experiencias@viajar.local");
    const published = await (await page.request.get("/api/v1/partner/experiences", { params: { status: "published", page: 1, pageSize: 50 } })).json();
    const experience = published.data[0] as { id: string; name: string };
    const offset = 200 + Math.floor(Math.random() * 120) + (isMobile(testInfo) ? 1 : 0);
    const day = new Date(Date.now() + offset * 86_400_000);
    const isoDay = day.toISOString().slice(0, 10);
    const minute = String(Math.floor(Math.random() * 4) * 15).padStart(2, "0");
    const hour = String(6 + Math.floor(Math.random() * 3)).padStart(2, "0");
    const created = await page.request.post(`/api/v1/partner/experiences/${experience.id}/sessions`, {
      data: { startsAt: new Date(`${isoDay}T${hour}:${minute}:00-03:00`).toISOString(), capacity: 6, priceCents: null },
    });
    expect(created.ok(), await created.text()).toBeTruthy();

    const tourist = await playwright.request.newContext({ baseURL: testInfo.project.use.baseURL ?? "http://localhost:3000" });
    expect((await tourist.post("/api/v1/auth/login", { data: { email: "turista@viajar.local", password: PASSWORD } })).ok()).toBeTruthy();
    const session = (await created.json()) as { id: string };
    const reservation = await tourist.post("/api/v1/reservations", { data: { selection: { kind: "experience", sessionId: session.id, participants: 2 }, idempotencyKey: randomUUID() } });
    expect(reservation.ok(), await reservation.text()).toBeTruthy();
    const { code } = (await reservation.json()) as { code: string };
    const paid = await tourist.post(`/api/v1/reservations/${code}/pay`, { data: { method: "demo_pix" } });
    expect(paid.ok(), await paid.text()).toBeTruthy();
    await tourist.dispose();

    await page.addInitScript(() => {
      window.print = () => {
        (window as unknown as { __printed: boolean }).__printed = true;
      };
    });
    await page.goto(`/parceiro/experiencias/${experience.id}/sessoes?mes=${isoDay.slice(0, 7)}`);
    const time = new RegExp(`sessão das ${hour}:${minute}`);
    const dayLabel = `${Number(isoDay.slice(8, 10))} de ${new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${isoDay}T12:00:00Z`))}`;
    const dayGroup = page.locator("main ol > li").filter({ has: page.getByRole("heading", { name: dayLabel }) });
    await dayGroup.getByRole("button", { name: new RegExp(`Participantes da ${time.source}`) }).click();
    const sheet = page.getByRole("dialog").filter({ hasText: "Lista de participantes" });
    await expect(sheet.getByText(code)).toBeVisible();
    await expect(sheet.getByText("2 participantes em 1 reserva", { exact: false })).toBeVisible();
    await sheet.getByRole("button", { name: "Imprimir lista" }).click();
    expect(await page.evaluate(() => (window as unknown as { __printed?: boolean }).__printed)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();

    await dayGroup.getByRole("button", { name: new RegExp(`Cancelar ${time.source}`) }).click();
    const blocked = await confirmDialog(page, "Cancelar esta sessão?");
    await expect(blocked.getByText(/2 vagas reservadas/)).toBeVisible();
    await blocked.getByRole("button", { name: "Cancelar sessão" }).click();
    await expect(blocked.getByRole("alert")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(blocked).toBeHidden();

    await page.goto(`/parceiro/reservas?anuncio=${experience.id}&de=${isoDay}&ate=${isoDay}`);
    await expect(page.getByText(/reservas? encontradas?/)).toBeVisible();
    const opener = isMobile(testInfo) ? page.locator("main ul.md\\:hidden button").filter({ hasText: code }) : page.getByRole("button", { name: `Abrir reserva ${code}` });
    const drawer = page.getByRole("dialog", { name: code });
    await expectClosesWithEscape(page, () => opener.click(), drawer);
    await opener.click();
    await drawer.getByRole("button", { name: "Fechar" }).click();
    await expect(drawer).toBeHidden();
    await opener.click();
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Marcar como concluída" })).toBeDisabled();
    await drawer.getByRole("button", { name: "Cancelar reserva" }).click();
    const cancelDialog = page.getByRole("dialog", { name: `Cancelar reserva ${code}?` });
    await expect(cancelDialog).toBeVisible();
    await cancelDialog.locator("button[type=submit]").click();
    await expect(cancelDialog.getByText("Conte o motivo do cancelamento")).toBeVisible();
    await cancelDialog.getByRole("button", { name: "Manter reserva" }).click();
    await expect(cancelDialog).toBeHidden();
    await opener.click();
    await drawer.getByRole("button", { name: "Cancelar reserva" }).click();
    await cancelDialog.getByRole("textbox", { name: "Motivo do cancelamento" }).fill("Guia indisponível nesta data, teste automatizado");
    await cancelDialog.locator("button[type=submit]").click();
    await expect(page.getByText(new RegExp(`Reserva ${code} cancelada`))).toBeVisible();
    await expect(cancelDialog).toBeHidden();
    await opener.click();
    await expect(drawer.getByText("Cancelada")).toBeVisible();
    await page.keyboard.press("Escape");

    await page.goto(`/parceiro/experiencias/${experience.id}/sessoes?mes=${isoDay.slice(0, 7)}`);
    await dayGroup.getByRole("button", { name: new RegExp(`Cancelar ${time.source}`) }).click();
    const free = await confirmDialog(page, "Cancelar esta sessão?");
    await free.getByRole("button", { name: "Cancelar sessão" }).click();
    await expect(page.getByText("Sessão cancelada.")).toBeVisible();
    expect(problems.problems).toEqual([]);
  });

  test("operação: reservas, avaliações, relatórios e perfil comercial", async ({ page }, testInfo) => {
    const problems = watch(page);
    await apiLogin(page, "hospedagem@viajar.local");

    await page.goto("/parceiro/reservas");
    await expect(page.getByText(/reservas? encontradas?/)).toBeVisible();
    await page.locator("#filter-status").click();
    await page.getByRole("option", { name: "Concluída" }).click();
    await page.waitForURL(/status=completed/);
    await page.locator("#filter-listing").click();
    await page.getByRole("option").nth(1).click();
    await page.waitForURL(/anuncio=/);
    await page.locator("#filter-from").fill("2025-01-01");
    await page.waitForURL(/de=2025-01-01/);
    await page.locator("#filter-to").fill("2027-12-31");
    await page.waitForURL(/ate=2027-12-31/);
    await page.getByRole("button", { name: "Limpar filtros" }).first().click();
    await page.waitForURL((url) => url.pathname === "/parceiro/reservas" && url.search === "");
    const opener = isMobile(testInfo) ? page.locator("main ul.md\\:hidden > li > button").first() : page.getByRole("button", { name: /Abrir reserva/ }).first();
    const drawer = page.getByRole("dialog");
    await expectClosesWithEscape(page, () => opener.click(), drawer);
    await opener.click();
    await drawer.getByRole("button", { name: "Fechar" }).click();
    await expect(drawer).toBeHidden();
    const nextPage = page.getByRole("button", { name: /Próxima/ });
    if (await nextPage.count()) {
      await nextPage.first().click();
      await page.waitForURL(/pagina=2/);
    }

    await page.goto("/parceiro/avaliacoes");
    const replyButton = page.getByRole("button", { name: "Responder", exact: true }).first();
    if (await replyButton.count()) {
      await replyButton.click();
      const replyForm = page.locator('form[aria-label^="Responder avaliação de"]');
      await expect(replyForm).toBeVisible();
      await replyForm.getByRole("textbox", { name: "Sua resposta" }).fill("");
      await replyForm.getByRole("button", { name: "Publicar resposta" }).click();
      await expect(replyForm.locator('[id$="-error"]')).toBeVisible();
      await replyForm.getByRole("button", { name: "Cancelar" }).click();
      await expect(replyForm).toBeHidden();
    }
    const editReply = page.getByRole("button", { name: "Editar resposta" }).first();
    await expect(editReply).toBeVisible();
    await editReply.click();
    const editForm = page.locator('form[aria-label^="Responder avaliação de"]');
    const current = await editForm.getByRole("textbox", { name: "Sua resposta" }).inputValue();
    expect(current.length).toBeGreaterThan(0);
    await editForm.getByRole("button", { name: "Cancelar" }).click();
    await expect(editForm).toBeHidden();
    await expect(page.getByText(current).first()).toBeVisible();

    await page.goto("/parceiro/relatorios");
    await page.locator("#report-from").fill("2026-06-01");
    await page.waitForURL(/de=2026-06-01/);
    await page.locator("#report-to").fill("2026-01-01");
    await page.waitForURL(/ate=2026-01-01/);
    await expect(page.getByText("O fim do período precisa ser depois do início.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Baixar CSV" })).toBeDisabled();
    await page.locator("#report-from").fill("2026-01-01");
    await page.waitForURL(/de=2026-01-01/);
    await page.locator("#report-to").fill("2026-12-31");
    await page.waitForURL(/ate=2026-12-31/);
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar CSV" }).click();
    expect((await download).suggestedFilename()).toBe("viajar-relatorio-2026-01-01-a-2026-12-31.csv");
    await expect(page.getByText("Relatório baixado.")).toBeVisible();

    await page.goto("/parceiro/perfil");
    const phone = page.getByRole("textbox", { name: "Telefone de contato" });
    await expect(phone).toHaveValue(/\(\d{2}\) \d{4,5}-\d{4}/);
    const original = await phone.inputValue();
    const save = page.getByRole("button", { name: "Salvar perfil" });
    await expect(save).toBeDisabled();
    await phone.fill("");
    await phone.pressSequentially("41999998888");
    await expect(phone).toHaveValue("(41) 99999-8888");
    await page.getByRole("button", { name: "Desfazer alterações" }).click();
    await expect(phone).toHaveValue(original);
    await phone.fill("12");
    await save.click();
    await expect(page.getByText("Informe um telefone válido com DDD")).toBeVisible();
    await phone.fill("");
    await phone.pressSequentially(original.replace(/\D/g, "") === "41999998888" ? "41999997777" : "41999998888");
    await save.click();
    await expect(page.getByText("Perfil comercial atualizado.")).toBeVisible();
    await phone.fill("");
    await phone.pressSequentially(original.replace(/\D/g, ""));
    await save.click();
    await expect(save).toBeDisabled();
    await expect(phone).toHaveValue(original);
    expect(problems.problems).toEqual([]);
  });

  test("parceiro em análise vê a explicação em todas as rotas da área", async ({ page }, testInfo) => {
    const problems = watch(page);
    await apiLogin(page, "parceiro.pendente@viajar.local");
    for (const path of ["/parceiro", "/parceiro/hospedagens", "/parceiro/experiencias/novo", "/parceiro/disponibilidade", "/parceiro/reservas", "/parceiro/avaliacoes", "/parceiro/relatorios", "/parceiro/notificacoes", "/parceiro/perfil"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Sua solicitação está em análise", level: 1 })).toBeVisible();
      await expect(page.getByText("Parceria em análise", { exact: false })).toBeVisible();
      expect(pathOf(page)).toBe(path);
    }
    expect(await sidebarHrefs(page, testInfo)).toEqual(["/parceiro"]);
    await page.getByRole("link", { name: "Acompanhar solicitação" }).click();
    await page.waitForURL((url) => url.pathname === "/seja-parceiro");
    expect(problems.problems).toEqual([]);
  });
});
