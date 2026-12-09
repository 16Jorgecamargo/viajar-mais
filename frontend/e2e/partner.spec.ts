import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const PNG_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGP4/58BL2IYVTCqYFTBqIJBAgBpcD/Bs1dyRgAAAABJRU5ErkJggg==",
  "base64",
);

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

test.describe("área do parceiro de hospedagem", () => {
  test("cria rascunho, cadastra acomodação, envia foto e manda para análise", async ({ page }, testInfo) => {
    const name = `Pousada Teste E2E ${testInfo.project.name} ${Date.now()}`;
    await login(page, "hospedagem@viajar.local", "/parceiro");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Carlos");

    await page.goto("/parceiro/hospedagens/novo");
    await page.getByRole("textbox", { name: "Nome do estabelecimento" }).fill(name);
    const destination = page.getByRole("combobox", { name: "Destino" });
    await destination.click();
    await destination.fill("Vila Velha");
    await page.getByRole("option", { name: /Vila Velha/ }).first().click();
    await page.getByRole("combobox", { name: "Tipo de hospedagem" }).click();
    await page.getByRole("option", { name: "Pousada", exact: true }).click();
    await page.getByRole("textbox", { name: "Endereço" }).fill("Rodovia do Café, km 14, Ponta Grossa");
    await page.getByRole("textbox", { name: "Resumo" }).fill("Pousada de teste com vista para os arenitos");
    await page.getByRole("textbox", { name: "Descrição completa" }).fill("Pousada criada pelo teste automatizado, com quartos amplos, café colonial e trilha até o mirante.");
    await page.getByRole("button", { name: "Criar rascunho" }).click();

    await page.waitForURL(/\/parceiro\/hospedagens\/[0-9a-f-]+\/acomodacoes$/);
    await expect(page.getByRole("heading", { name: "Nenhuma acomodação cadastrada" })).toBeVisible();
    await page.getByRole("button", { name: "Adicionar acomodação" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Nova acomodação" });
    await dialog.getByRole("textbox", { name: "Nome da acomodação" }).fill("Suíte com varanda");
    await dialog.getByRole("spinbutton", { name: "Capacidade de hóspedes" }).fill("3");
    await dialog.getByRole("spinbutton", { name: "Unidades iguais" }).fill("2");
    await dialog.getByRole("textbox", { name: "Diária base" }).fill("32000");
    await dialog.getByRole("button", { name: "Adicionar acomodação" }).click();
    await expect(page.getByText("Suíte com varanda adicionada.")).toBeVisible();
    await expect(page.getByText("Suíte com varanda", { exact: true }).filter({ visible: true }).first()).toBeVisible();

    await page.getByRole("navigation", { name: "Seções da hospedagem" }).getByRole("link", { name: /Fotos/ }).click();
    await page.waitForURL(/aba=fotos/);
    await page.locator('input[type="file"]').setInputFiles({ name: "fachada.png", mimeType: "image/png", buffer: PNG_PIXEL });
    await expect(page.getByText("Capa", { exact: true })).toBeVisible();

    const statusPanel = page.getByRole("complementary", { name: "Situação do anúncio" });
    await expect(statusPanel.getByText("Rascunho, visível só para você")).toBeVisible();
    await statusPanel.getByRole("button", { name: "Enviar para análise" }).click();
    await page.getByRole("dialog", { name: "Enviar para análise?" }).getByRole("button", { name: "Enviar para análise" }).click();
    await expect(page.getByText("Anúncio enviado para análise.")).toBeVisible();
    await expect(statusPanel.getByText("Em análise pela equipe Viajar+")).toBeVisible();

    await page.goto("/parceiro/hospedagens?status=pending_review");
    await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  });
});
