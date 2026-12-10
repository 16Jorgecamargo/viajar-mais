import { expect, test, type Page } from "@playwright/test";
import { readVerificationCode } from "./mailbox";

const APPROVED_CARD = "4242 4242 4242 4242";
const DECLINED_CARD = "4242 4242 4242 0000";

async function fillNewCard(page: Page, number: string) {
  await expect(page.getByRole("button", { name: /Tentar pagar de novo|^Pagar R\$/ })).toBeEnabled({ timeout: 20_000 });
  const otherCard = page.getByRole("radio", { name: /Usar outro cartão/ });
  if ((await otherCard.count()) > 0 && (await otherCard.getAttribute("aria-checked")) !== "true") await otherCard.click();
  const expiryYear = String((new Date().getFullYear() + 3) % 100).padStart(2, "0");
  await page.getByRole("textbox", { name: /Nome impresso no cartão/ }).fill("Turista de Teste");
  await page.getByRole("textbox", { name: /Número do cartão/ }).fill(number);
  await page.getByRole("textbox", { name: /Validade/ }).fill(`12/${expiryYear}`);
  await page.getByRole("textbox", { name: /CVV/ }).fill("123");
}

const PASSWORD = "Viajar@2026";
const TOURIST = "turista@viajar.local";
const STAY_SLUG = "chale-da-geada";

interface Problems {
  list: string[];
}

function watch(page: Page): Problems {
  const problems: Problems = { list: [] };
  page.on("pageerror", (error) => problems.list.push(`pageerror: ${error.message}`));
  page.on("response", (response) => {
    if (response.status() >= 500) problems.list.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (text.startsWith("Failed to load resource")) return;
    problems.list.push(`console: ${text.slice(0, 300)}`);
  });
  return problems;
}

function expectClean(problems: Problems) {
  expect(problems.list, problems.list.join("\n")).toEqual([]);
}

async function enterLanding(page: Page) {
  await page.goto("/");
  const quiet = page.locator("#entryQuiet");
  await quiet.waitFor({ state: "visible", timeout: 8_000 }).catch(() => undefined);
  if (await quiet.isVisible()) await quiet.click();
  await expect(page.locator("html")).not.toHaveClass(/entry-pending/, { timeout: 10_000 });
}

async function loginAsTouristWithDemoButton(page: Page, next = "/conta") {
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  const demo = page.getByRole("button", { name: /^Entrar como Turista/ });
  await expect(demo).toBeEnabled();
  await demo.click();
  await page.waitForURL((url) => url.pathname === next);
}

async function openSidebar(page: Page, isMobile: boolean) {
  if (!isMobile) return page.getByRole("navigation", { name: "Minha conta" });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  return page.getByRole("dialog").getByRole("navigation");
}

function isoDay(offset: number): string {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

test.describe("botões do site público", () => {
  test("landing, cabeçalho, menu móvel e rodapé", async ({ page, isMobile }) => {
    const problems = watch(page);
    await page.goto("/");
    const quiet = page.locator("#entryQuiet");
    await quiet.waitFor({ state: "visible", timeout: 8_000 }).catch(() => undefined);
    if (await quiet.isVisible()) {
      await page.keyboard.press("Escape");
      await expect(page.locator("html")).not.toHaveClass(/entry-pending/, { timeout: 10_000 });
    }
    await page.locator("#destinationInput").fill("Antonina");
    await page.locator("#searchForm").getByRole("button", { name: "Explorar" }).click();
    await page.waitForURL(/\/explorar\?/);
    expect(page.url()).toContain("tipo=hospedagens");
    expect(page.url()).toContain("destino=antonina");
    await expect(page.getByRole("button", { name: "Remover filtro Antonina" })).toBeVisible();

    await enterLanding(page);
    const explore = page.locator('a[href="/explorar"]:visible').first();
    await explore.click();
    await page.waitForURL("**/explorar");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");

    if (isMobile) {
      const trigger = page.getByRole("banner").getByRole("button", { name: "Abrir menu" });
      await trigger.click();
      const sheet = page.getByRole("dialog", { name: "Menu principal" });
      await expect(sheet).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await trigger.click();
      await sheet.getByRole("link", { name: "Destinos" }).click();
      await page.waitForURL("**/destinos");
      await expect(sheet).toBeHidden();
    } else {
      await page.getByRole("banner").getByRole("link", { name: "Destinos", exact: true }).click();
      await page.waitForURL("**/destinos");
    }
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.getByRole("contentinfo").getByRole("link", { name: "Blog" }).click();
    await page.waitForURL("**/blog");
    await page.getByRole("searchbox").fill("gralha");
    await page.getByRole("search").getByRole("button", { name: "Buscar" }).click();
    await expect(page).toHaveURL(/[?&]q=gralha/);
    await page.getByRole("main").getByRole("link").filter({ hasText: /gralha/i }).first().click();
    await page.waitForURL(/\/blog\/[^/?]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expectClean(problems);
  });

  test("explorar: abas, nota, ordenação, paginação e favoritos sem login", async ({ page, isMobile }) => {
    const problems = watch(page);
    await page.goto("/explorar");
    await page.getByRole("tab", { name: "Experiências" }).click();
    await expect(page).toHaveURL(/tipo=experiencias/);
    await page.getByRole("tab", { name: "Tudo" }).click();
    await expect(page).not.toHaveURL(/tipo=/);

    if (isMobile) {
      await page.getByRole("button", { name: /^Filtros/ }).click();
      const sheet = page.getByRole("dialog", { name: "Filtros" });
      await expect(sheet).toBeVisible();
      await sheet.getByRole("button", { name: "Nota 4 ou mais" }).click();
      await expect(page).toHaveURL(/nota=4/);
      await sheet.getByRole("button", { name: /^Ver \d+ resultados?$/ }).click();
      await expect(sheet).toBeHidden();
    } else {
      await page.getByRole("complementary", { name: "Filtros" }).getByRole("button", { name: "Nota 4 ou mais" }).click();
      await expect(page).toHaveURL(/nota=4/);
    }
    const chip = page.getByRole("button", { name: /^Remover filtro Nota/ });
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page).not.toHaveURL(/nota=/);

    const sort = page.getByRole("combobox", { name: /Ordenar/ }).locator("visible=true");
    await sort.click();
    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(listbox).toBeHidden();

    const next = page.getByRole("button", { name: "Próxima página" });
    if (await next.isVisible()) {
      await next.click();
      await expect(page).toHaveURL(/pagina=2/);
    }

    await page.getByRole("button", { name: /^Salvar .+ nos favoritos$/ }).first().click();
    await page.waitForURL(/\/entrar\?next=%2Fexplorar/);
    expectClean(problems);
  });

  test("hospedagem: galeria, hóspedes, avaliações e painel de reserva", async ({ page, isMobile }) => {
    const problems = watch(page);
    await page.goto(`/hospedagens/${STAY_SLUG}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: /^Ampliar foto:/ }).first().click();
    const viewer = page.getByRole("dialog");
    await expect(viewer).toBeVisible();
    const nextPhoto = viewer.getByRole("button", { name: "Próxima foto" });
    if (await nextPhoto.isVisible()) await nextPhoto.click();
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await page.getByRole("button", { name: /^Ampliar foto:/ }).first().click();
    await expect(viewer).toBeVisible();
    await viewer.getByRole("button", { name: /Fechar/ }).click();
    await expect(viewer).toBeHidden();

    const more = page.getByRole("button", { name: "Mais um hóspede" });
    if (await more.isVisible()) {
      await more.click();
      await expect(page).toHaveURL(/guests=\d/);
    }

    const sortReviews = page.getByRole("combobox", { name: "Ordenar avaliações" });
    if (await sortReviews.isVisible()) {
      await sortReviews.click();
      await page.getByRole("option").last().click();
      await expect(page.getByRole("listbox")).toBeHidden();
    }

    if (isMobile) {
      await page.getByRole("button", { name: /Escolher datas|Revisar e reservar|Ver datas/ }).first().click();
      const sheet = page.getByRole("dialog");
      await expect(sheet).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
    } else {
      await expect(page.getByRole("complementary").first()).toBeVisible();
    }

    await page.getByRole("button", { name: /^Salvar .+ nos favoritos$/ }).first().click();
    await page.waitForURL(/\/entrar\?next=%2Fhospedagens%2F/);
    expectClean(problems);
  });

  test("experiência, destino, roteiros e seja parceiro abrem sem erro", async ({ page, request }) => {
    const problems = watch(page);
    const list = await (await request.get("/api/v1/experiences", { params: { pageSize: 1 } })).json();
    const slug = (list.data as { slug: string }[])[0]!.slug;
    await page.goto(`/experiencias/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const session = page.getByRole("radiogroup", { name: "Horário" }).getByRole("radio").first();
    if (await session.isVisible()) {
      await session.click();
      await expect(page).toHaveURL(/session=/);
    }

    await page.goto("/destinos");
    const region = page.getByRole("button", { name: /: \d+ destinos?$/ }).first();
    await region.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/regiao=/);
    await expect(page.getByRole("button", { name: /: \d+ destinos?$/, pressed: true })).toHaveCount(1);
    await page.getByRole("link", { name: /^Ver destino / }).first().click();
    await page.waitForURL(/\/destinos\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/roteiros");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/seja-parceiro");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expectClean(problems);
  });
});

test.describe("autenticação", () => {
  test("senha errada, recuperar senha, link inválido e cadastro com validação", async ({ page }, testInfo) => {
    const problems = watch(page);
    await page.goto("/entrar");
    await page.getByRole("textbox", { name: "E-mail" }).fill(TOURIST);
    await page.getByRole("textbox", { name: "Senha" }).fill("SenhaErrada123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: /senha/i })).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);

    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    await page.waitForURL("**/recuperar-senha");
    await page.getByRole("textbox", { name: "E-mail" }).fill("ninguem@viajar.local");
    await page.getByRole("button", { name: "Enviar link de recuperação" }).click();
    await expect(page.getByText("ninguem@viajar.local")).toBeVisible();
    await page.getByRole("button", { name: "Usar outro e-mail" }).click();
    await expect(page.getByRole("textbox", { name: "E-mail" })).toBeVisible();

    await page.goto("/redefinir-senha?token=abc");
    await expect(page.getByText(/link|endereço/i).first()).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nova senha" })).toHaveCount(0);

    await page.goto("/cadastro");
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveAttribute("aria-invalid", "true");

    const stamp = `${Date.now()}${testInfo.project.name[0]}`;
    const email = `cliques.${stamp}@viajar.local`;
    await page.getByRole("textbox", { name: "Nome completo" }).fill("Teste de Cliques");
    await page.getByRole("textbox", { name: "E-mail" }).fill(email);
    await page.getByRole("textbox", { name: "Celular" }).fill("41998123456");
    await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
    await page.getByRole("checkbox", { name: /Li e aceito/ }).click();
    await page.getByRole("button", { name: "Criar conta" }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/conta") || url.pathname === "/confirmar-email");
    if (new URL(page.url()).pathname === "/confirmar-email") {
      await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
      await page.getByRole("textbox", { name: "Código de confirmação" }).fill("000000");
      await page.getByRole("button", { name: "Confirmar e entrar" }).click();
      await expect(page.getByRole("alert").filter({ hasText: /Código incorreto|expirou/ }).first()).toBeVisible();
      await page.getByRole("textbox", { name: "Código de confirmação" }).fill(await readVerificationCode(email));
      await page.getByRole("button", { name: "Confirmar e entrar" }).click();
      await page.waitForURL((url) => url.pathname.startsWith("/conta"));
      await expect(page.getByText(/E-mail confirmado. Boas-vindas, Teste!/)).toBeVisible();
    } else {
      await expect(page.getByText(/Boas-vindas, Teste!/)).toBeVisible();
    }

    await page.goto("/conta/configuracoes");
    await page.getByRole("button", { name: "Excluir conta" }).click();
    const dialog = page.getByRole("dialog", { name: "Excluir sua conta?" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "Excluir conta" }).click();
    const confirm = dialog.getByRole("button", { name: /Excluir/ }).last();
    await expect(confirm).toBeDisabled();
    await dialog.getByRole("textbox").fill("EXCLUIR");
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await page.waitForURL((url) => url.pathname === "/" || url.pathname === "/landing.html");
    const relogin = await page.request.post("/api/v1/auth/login", { data: { email, password: PASSWORD } });
    expect(relogin.status()).toBe(401);
    expectClean(problems);
  });
});

test.describe("área do turista", () => {
  test("menu lateral, sino e menu da conta mantêm a área do turista", async ({ page, isMobile }) => {
    const problems = watch(page);
    await loginAsTouristWithDemoButton(page);
    const items = ["Reservas", "Meus roteiros", "Favoritos", "Avaliações", "Pagamentos", "Fidelidade", "Visão geral"];
    for (const label of items) {
      const nav = await openSidebar(page, isMobile);
      const link = nav.getByRole("link", { name: new RegExp(`^${label}`) });
      const href = await link.getAttribute("href");
      await link.click();
      await page.waitForURL((url) => url.pathname === href);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      const after = await openSidebar(page, isMobile);
      await expect(after.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
      await expect(after.getByRole("link", { name: "Meus roteiros" })).toBeVisible();
      if (isMobile) await page.keyboard.press("Escape");
    }

    await page.goto("/conta/reservas");
    await page.getByRole("link", { name: /^Notificações/ }).locator("visible=true").first().click();
    await page.waitForURL("**/conta/notificacoes");
    const nav = await openSidebar(page, isMobile);
    await expect(nav.getByRole("link", { name: "Reservas" })).toHaveAttribute("href", "/conta/reservas");
    await expect(nav.getByRole("link", { name: "Visão geral" })).toHaveAttribute("href", "/conta");
    if (isMobile) await page.keyboard.press("Escape");

    const menuButton = page.getByRole("button", { name: /^Menu da conta de/ }).locator("visible=true").first();
    await menuButton.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Área do parceiro|Administração/ })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await menuButton.click();
    await menu.getByRole("menuitem", { name: "Perfil" }).click();
    await page.waitForURL("**/conta/perfil");
    await menuButton.click();
    await menu.getByRole("menuitem", { name: "Configurações" }).click();
    await page.waitForURL("**/conta/configuracoes");
    await page.getByRole("button", { name: "Voltar" }).click();
    await page.waitForURL("**/conta/reservas");
    expect(page.url()).not.toMatch(/\/(parceiro|admin)/);
    expectClean(problems);
  });

  test("notificações, reservas, fidelidade, avaliações e favoritos respondem aos cliques", async ({ page }) => {
    const problems = watch(page);
    await loginAsTouristWithDemoButton(page, "/conta/notificacoes");
    const list = page.getByRole("region", { name: "Lista de notificações" });
    await page.getByRole("tab", { name: /Não lidas/ }).click();
    await expect(page).toHaveURL(/filtro=nao-lidas/);
    await page.getByRole("tab", { name: "Todas" }).click();
    await expect(page).not.toHaveURL(/filtro=/);
    const markAll = list.getByRole("button", { name: "Marcar todas como lidas" });
    if (await markAll.isEnabled()) {
      await markAll.click();
      await expect(markAll).toBeDisabled();
    }
    await expect(list.getByRole("button", { name: /^Marcar ".*" como lida$/ })).toHaveCount(0);

    await page.goto("/conta/reservas");
    const statusTabs = page.getByRole("tablist", { name: "Filtrar por situação" }).getByRole("tab");
    const tabCount = await statusTabs.count();
    for (let index = tabCount - 1; index >= 0; index -= 1) {
      await statusTabs.nth(index).click();
      await expect(statusTabs.nth(index)).toHaveAttribute("aria-selected", "true");
    }
    await page.getByRole("combobox", { name: "Filtrar por tipo" }).click();
    await page.getByRole("option", { name: "Só experiências" }).click();
    await expect(page).toHaveURL(/kind=experience/);
    await page.getByRole("combobox", { name: "Filtrar por tipo" }).click();
    await page.getByRole("option", { name: "Todos os tipos" }).click();
    await expect(page).not.toHaveURL(/kind=/);

    await page.goto("/conta/reservas/VJ-DEMO30");
    await expect(page.getByRole("group", { name: "Ações da reserva" })).toBeVisible();
    await expect(page.url()).toContain("/conta/reservas/VJ-DEMO30");

    await page.goto("/conta/fidelidade");
    const redeem = page.getByRole("button", { name: /^Resgatar / }).first();
    await redeem.click();
    const redeemDialog = page.getByRole("dialog");
    await expect(redeemDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(redeemDialog).toBeHidden();

    await page.goto("/conta/avaliacoes");
    await page.getByRole("tab", { name: "Minhas avaliações" }).click();
    await expect(page).toHaveURL(/aba=minhas/);
    await page.getByRole("tab", { name: /Para avaliar/ }).click();
    await expect(page).not.toHaveURL(/aba=/);

    await page.goto("/conta/favoritos");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/conta/pagamentos");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expectClean(problems);
  });

  test("roteiro: criar, renomear dia, adicionar e remover atividade, excluir", async ({ page }, testInfo) => {
    const problems = watch(page);
    await loginAsTouristWithDemoButton(page, "/conta/roteiros");
    const title = `Roteiro cliques ${Date.now()}${testInfo.project.name[0]}`;
    await page.getByRole("button", { name: "Novo roteiro" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Novo roteiro" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Nome do roteiro" }).fill(title);
    await dialog.getByRole("button", { name: /Criar roteiro/ }).click();
    await expect(dialog.getByText("Escolha as datas de ida e volta.")).toBeVisible();
    await dialog.getByRole("button", { name: /Ida e volta/ }).click();
    const days = page.getByRole("grid").first().locator("button:not([disabled])");
    await days.nth(2).click();
    await days.nth(4).click();
    await page.getByRole("button", { name: "Aplicar" }).click();
    await dialog.getByRole("button", { name: /Criar roteiro/ }).click();
    await page.waitForURL(/\/conta\/roteiros\/[^/]+$/);
    await expect(page.getByText(title).first()).toBeVisible();

    await page.getByRole("button", { name: /dia 1$/ }).first().click();
    await page.getByRole("textbox", { name: "Título do dia 1" }).fill("Chegada");
    await page.getByRole("button", { name: "Salvar título" }).click();
    await expect(page.getByText("Chegada").first()).toBeVisible();

    await page.getByRole("button", { name: /Adicionar atividade/ }).first().click();
    const add = page.getByRole("dialog", { name: "Adicionar atividade" });
    await expect(add).toBeVisible();
    await add.getByRole("tab", { name: /Anotação/ }).click();
    await add.getByRole("textbox", { name: "Anotação" }).fill("Café colonial na praça");
    await add.getByRole("button", { name: /^Adicionar/ }).last().click();
    await expect(add).toBeHidden();
    await expect(page.getByText("Café colonial na praça")).toBeVisible();

    await page.getByRole("button", { name: /^Ações de .*Café colonial/ }).click();
    await page.getByRole("menuitem", { name: /Remover/ }).click();
    const confirmRemove = page.getByRole("dialog", { name: "Remover esta atividade?" });
    await confirmRemove.getByRole("button", { name: /^Remover/ }).click();
    await expect(page.getByText("Café colonial na praça")).toHaveCount(0);

    await page.goto("/conta/roteiros");
    await page.getByRole("button", { name: `Ações do roteiro ${title}` }).click();
    await page.getByRole("menuitem", { name: "Excluir roteiro" }).click();
    const confirmDelete = page.getByRole("dialog", { name: "Excluir este roteiro?" });
    await confirmDelete.getByRole("button", { name: /Excluir/ }).click();
    await expect(page.getByText(title)).toHaveCount(0);
    expectClean(problems);
  });

  test("configurações: troca de senha com retorno, avisos e comunicações; perfil", async ({ page }) => {
    const problems = watch(page);
    await loginAsTouristWithDemoButton(page, "/conta/configuracoes");
    const temporary = "Viajar@2027x";
    const form = page.getByRole("form", { name: "Alterar senha" });
    await form.getByRole("textbox", { name: "Senha atual" }).fill(PASSWORD);
    await form.getByRole("textbox", { name: "Nova senha" }).fill(temporary);
    const firstChange = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/password") && response.request().method() === "PATCH");
    await form.getByRole("button", { name: /Alterar senha/ }).click();
    expect((await firstChange).ok()).toBeTruthy();
    await expect(page.getByText(/[Ss]enha (alterada|atualizada)/).first()).toBeVisible();
    await form.getByRole("textbox", { name: "Senha atual" }).fill(temporary);
    await form.getByRole("textbox", { name: "Nova senha" }).fill(PASSWORD);
    const secondChange = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/password") && response.request().method() === "PATCH");
    await form.getByRole("button", { name: /Alterar senha/ }).click();
    expect((await secondChange).ok()).toBeTruthy();
    const check = await page.request.post("/api/v1/auth/login", { data: { email: TOURIST, password: PASSWORD } });
    expect(check.ok()).toBeTruthy();

    const marketing = page.getByRole("switch", { name: "Novidades e ofertas por e-mail" });
    const before = await marketing.getAttribute("aria-checked");
    await marketing.click();
    await expect(marketing).not.toHaveAttribute("aria-checked", before ?? "");
    await marketing.click();
    await expect(marketing).toHaveAttribute("aria-checked", before ?? "");

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar arquivo" }).click();
    expect((await download).suggestedFilename()).toMatch(/\.json$/);

    await page.goto("/conta/perfil");
    const city = page.getByRole("textbox", { name: "Cidade" }).or(page.getByRole("combobox", { name: "Cidade" }));
    await expect(city.first()).toBeVisible();
    const bio = page.getByRole("textbox", { name: "Apresentação" });
    const text = `Gosto de cliques em botões. ${Date.now()}`;
    await bio.fill(text);
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil atualizado.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Apresentação" })).toHaveValue(text);
    expectClean(problems);
  });

  test("checkout: Pix e cartão recusado depois aprovado", async ({ page, request, isMobile }) => {
    const problems = watch(page);
    const detail = await (await request.get(`/api/v1/accommodations/${STAY_SLUG}`)).json();
    const unitId: string = detail.units[0].id;
    const calendar = await (await request.get(`/api/v1/accommodations/${STAY_SLUG}/availability`, { params: { unitId, from: isoDay(40), to: isoDay(300) } })).json();
    const days: { date: string; availableUnits: number; closed: boolean }[] = calendar.days;
    const open = (index: number) => days[index] && !days[index]!.closed && days[index]!.availableUnits > 0;
    const candidates = days.map((_, index) => index).filter((index) => open(index) && open(index + 1));
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    expect(pick, "data livre").not.toBeUndefined();
    const checkIn = days[pick!]!.date;
    const checkOut = isoDay(40 + pick! + 1);
    await loginAsTouristWithDemoButton(page, `/hospedagens/${STAY_SLUG}`);
    await page.goto(`/hospedagens/${STAY_SLUG}?unit=${unitId}&checkIn=${checkIn}&checkOut=${checkOut}&guests=1`);
    if (isMobile) await page.getByRole("button", { name: "Revisar e reservar" }).click();
    const reserve = page.getByRole("button", { name: "Reservar", exact: true });
    await expect(reserve).toBeEnabled({ timeout: 20_000 });
    await reserve.click();
    await page.waitForURL(/\/reservar\/VJ-[A-Z0-9]{6}$/);

    await page.getByRole("radio", { name: /Pix/ }).click();
    await expect(page.getByRole("textbox", { name: /Número do cartão/ })).toHaveCount(0);
    await page.getByRole("radio", { name: /^Cartão/ }).click();
    await fillNewCard(page, DECLINED_CARD);
    await page.getByRole("button", { name: /^Pagar R\$/ }).click();
    await expect(page.getByText("Pagamento recusado.", { exact: false })).toBeVisible();
    await fillNewCard(page, APPROVED_CARD);
    await page.getByRole("button", { name: /Tentar pagar de novo|^Pagar R\$/ }).click();
    await expect(page.getByRole("heading", { name: "Reserva confirmada!" })).toBeVisible();
    const code = page.url().split("/").pop()!;

    await page.getByRole("link", { name: "Ver comprovante" }).click();
    await page.waitForURL(`**/conta/reservas/${code}**`);
    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Você recebe")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    await dialog.getByRole("textbox", { name: /Motivo do cancelamento/ }).fill("Teste de cliques");
    await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Reserva cancelada").first()).toBeVisible();

    await page.goto("/conta/pagamentos");
    await expect(page.getByText(code).locator("visible=true").first()).toBeVisible();
    expectClean(problems);
  });
});
