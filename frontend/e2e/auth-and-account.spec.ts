import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "Viajar@2026";

function generateCpf(): string {
  const base = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  if (base.every((digit) => digit === base[0])) base[8] = (base[0]! + 1) % 10;
  const checkDigit = (digits: number[]) => {
    const length = digits.length;
    const sum = digits.reduce((total, digit, index) => total + digit * (length + 1 - index), 0);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  const first = checkDigit(base);
  const second = checkDigit([...base, first]);
  return [...base, first, second].join("");
}

async function login(page: Page, email: string, next: string) {
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
  const submit = page.getByRole("button", { name: "Entrar", exact: true });
  const rateLimited = page.getByText("Muitas tentativas seguidas", { exact: false });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await submit.click();
    const outcome = await Promise.race([
      page.waitForURL(`**${next}`).then(() => "ok" as const),
      rateLimited.waitFor({ state: "visible" }).then(() => "limited" as const),
    ]);
    if (outcome === "ok") return;
    await page.waitForTimeout(62_000);
  }
  await page.waitForURL(`**${next}`);
}

async function logout(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: /Menu da conta de/ }).click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
  } else {
    await page.getByRole("complementary").getByRole("button", { name: "Sair" }).click();
  }
  await page.waitForURL((url) => url.pathname === "/" || url.pathname === "/landing.html");
}

test.describe("conta do turista", () => {
  test("login, edição de perfil, notificações e saída", async ({ page, isMobile }) => {
    await login(page, "turista@viajar.local", "/conta");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Marina");
    await expect(page.getByRole("heading", { name: "Avisos não lidos" })).toBeVisible();

    await page.goto("/conta/perfil");
    const bio = page.getByRole("textbox", { name: "Apresentação" });
    await expect(bio).toBeVisible();
    const newBio = `Gosto de serra, café colonial e trilhas leves. Teste ${Date.now()}`;
    await bio.fill(newBio);
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil atualizado.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Apresentação" })).toHaveValue(newBio);

    await page.goto("/conta/notificacoes?filtro=nao-lidas");
    const list = page.getByRole("region", { name: "Lista de notificações" });
    await expect(list.getByText(/^\d+ notificaç(ão|ões)$/)).toBeVisible();
    const markButtons = list.getByRole("button", { name: /^Marcar ".+" como lida$/ });
    const before = await markButtons.count();
    if (before > 0) {
      await markButtons.first().click();
      await expect(markButtons).toHaveCount(before - 1);
    } else {
      await expect(page.getByRole("heading", { name: "Tudo lido por aqui" })).toBeVisible();
    }

    await logout(page, isMobile);
    await page.goto("/conta");
    await expect(page).toHaveURL(/\/entrar\?next=%2Fconta/);
  });
});

test.describe("parceria", () => {
  test("solicitação de parceria e aprovação pelo admin", async ({ page, browser, isMobile }, testInfo) => {
    const stamp = `${Date.now()}${testInfo.project.name === "mobile" ? "m" : "d"}`;
    const email = `parceiro.e2e.${stamp}@viajar.local`;
    const tradeName = `Pousada Teste ${stamp}`;

    const registered = await page.request.post("/api/v1/auth/register", {
      data: { name: "Ana Teste Parceira", email, phone: "(41) 99812-3456", password: PASSWORD, acceptTerms: true, marketingOptIn: false },
    });
    expect(registered.status()).toBe(201);

    await page.goto("/seja-parceiro");
    await expect(page.getByRole("heading", { name: "Solicite sua parceria" })).toBeVisible();
    await page.getByRole("button", { name: "Enviar solicitação" }).click();
    await expect(page.getByText("Escolha o tipo de parceria")).toBeVisible();

    await page.getByRole("radio", { name: /Hospedagem/ }).click();
    await page.getByRole("textbox", { name: "Nome comercial" }).fill(tradeName);
    await page.getByRole("textbox", { name: /Documento/ }).fill(generateCpf());
    await expect(page.getByRole("textbox", { name: /Documento/ })).toHaveValue(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
    await page.getByRole("textbox", { name: "Telefone comercial" }).fill("41998123456");
    await expect(page.getByRole("textbox", { name: "Telefone comercial" })).toHaveValue("(41) 99812-3456");
    await page.getByRole("textbox", { name: "Conte sobre o seu negócio" }).fill("Pousada de quatro quartos perto do centro histórico, com café colonial.");
    await page.getByRole("button", { name: "Enviar solicitação" }).click();
    await expect(page.getByRole("heading", { name: "Recebemos sua solicitação" })).toBeVisible();
    await expect(page.getByText("Em análise")).toBeVisible();

    const adminContext = await browser.newContext({
      viewport: testInfo.project.use.viewport ?? undefined,
      isMobile,
      hasTouch: isMobile,
      locale: "pt-BR",
      baseURL: testInfo.project.use.baseURL,
    });
    const admin = await adminContext.newPage();
    await login(admin, "admin@viajar.local", "/admin/parceiros");
    await admin.getByRole("button", { name: new RegExp(tradeName) }).click();
    const drawer = admin.getByRole("dialog", { name: tradeName });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("button", { name: "Aprovar parceria" }).click();
    await admin.getByRole("button", { name: "Confirmar aprovação" }).click();
    await expect(admin.getByText(`${tradeName} aprovado.`, { exact: false })).toBeVisible();
    await expect(drawer.getByText("Aprovada")).toBeVisible();
    await admin.keyboard.press("Escape");
    await admin.getByRole("tab", { name: "Aprovadas" }).click();
    await expect(admin.getByRole("button", { name: new RegExp(tradeName) })).toBeVisible();
    await adminContext.close();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Parceria aprovada!" })).toBeVisible();

    await page.goto("/conta/notificacoes");
    const list = page.getByRole("region", { name: "Lista de notificações" });
    await expect(list.getByText("Parceria aprovada", { exact: true }).first()).toBeVisible();
    await expect(list.getByText(new RegExp(`Boas-vindas, ${tradeName}`))).toBeVisible();
    await list.getByRole("button", { name: "Marcar todas como lidas" }).click();
    await expect(list.getByRole("button", { name: /^Marcar ".*" como lida$/ })).toHaveCount(0);
    await expect(list.getByRole("button", { name: "Marcar todas como lidas" })).toBeDisabled();
  });
});
