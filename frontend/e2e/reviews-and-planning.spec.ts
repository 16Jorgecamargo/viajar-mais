import { expect, test, type APIRequestContext, type Page, type PlaywrightWorkerArgs } from "@playwright/test";
import { randomUUID } from "node:crypto";

const PASSWORD = "Viajar@2026";
const TOURIST = "turista@viajar.local";
const LODGING_PARTNER = "hospedagem@viajar.local";

function localIsoDay(offset: number): string {
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
  return formatter.format(new Date(Date.now() + offset * 86_400_000));
}

async function apiSession(playwright: PlaywrightWorkerArgs["playwright"], baseURL: string | undefined, email: string): Promise<APIRequestContext> {
  const context = await playwright.request.newContext({ baseURL });
  const response = await context.post("/api/v1/auth/login", { data: { email, password: PASSWORD } });
  expect(response.ok(), `login ${email}`).toBeTruthy();
  return context;
}

async function loginInBrowser(page: Page, email: string) {
  const response = await page.request.post("/api/v1/auth/login", { data: { email, password: PASSWORD } });
  expect(response.ok()).toBeTruthy();
}

async function completedStayReservation(tourist: APIRequestContext, partner: APIRequestContext): Promise<{ code: string; slug: string }> {
  const listings = (await (await partner.get("/api/v1/partner/accommodations", { params: { status: "published", pageSize: 50 } })).json()) as { data: { slug: string }[] };
  const checkIn = localIsoDay(0);
  const checkOut = localIsoDay(1);
  for (const listing of listings.data) {
    const detail = (await (await tourist.get(`/api/v1/accommodations/${listing.slug}`)).json()) as { units?: { id: string }[] };
    for (const unit of detail.units ?? []) {
      const selection = { kind: "lodging", unitId: unit.id, checkIn, checkOut, guests: 1 };
      const quote = (await (await tourist.post("/api/v1/reservations/quote", { data: { selection } })).json()) as { available?: boolean };
      if (!quote.available) continue;
      const created = await tourist.post("/api/v1/reservations", { data: { selection, idempotencyKey: randomUUID() } });
      expect(created.status()).toBe(201);
      const { code } = (await created.json()) as { code: string };
      const paid = await tourist.post(`/api/v1/reservations/${code}/pay`, { data: { method: "demo_pix" } });
      expect(paid.ok(), await paid.text()).toBeTruthy();
      const completed = await partner.post(`/api/v1/partner/reservations/${code}/complete`);
      expect(completed.ok(), await completed.text()).toBeTruthy();
      return { code, slug: listing.slug };
    }
  }
  throw new Error("Nenhuma hospedagem do parceiro com vaga para hoje");
}

test.describe("avaliação, favoritos e roteiros", () => {
  test.use({ actionTimeout: 20_000 });

  test("Fluxo 5: turista avalia reserva concluída e a avaliação aparece no anúncio", async ({ page, playwright, baseURL, isMobile }) => {
    const tourist = await apiSession(playwright, baseURL, TOURIST);
    const partner = await apiSession(playwright, baseURL, LODGING_PARTNER);
    const { code, slug } = await completedStayReservation(tourist, partner);

    const early = await tourist.post("/api/v1/reviews", { data: { reservationCode: "VJ-ZZZZZZ", rating: 5, comment: "Reserva que não existe para este teste." } });
    expect(early.status()).toBe(404);

    await loginInBrowser(page, TOURIST);
    await page.goto("/conta/avaliacoes");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: code, exact: true }) });
    await expect(card).toBeVisible();
    await card.getByRole("button", { name: "Avaliar agora" }).click();
    const form = card.getByRole("form");
    await form.getByRole("radio", { name: /^5 de 5/ }).check({ force: true });
    const comment = `Estadia tranquila, anfitrião atencioso e café caprichado. Teste ${isMobile ? "mobile" : "desktop"} ${code}`;
    await form.getByRole("textbox", { name: "Como foi?" }).fill(comment);
    await form.getByRole("button", { name: "Publicar avaliação" }).click();
    await expect(page.getByText("Obrigado! Sua avaliação foi publicada.")).toBeVisible();

    const duplicate = await tourist.post("/api/v1/reviews", { data: { reservationCode: code, rating: 4, comment: "Segunda avaliação para a mesma reserva." } });
    expect(duplicate.status()).toBe(409);

    await page.goto(`/hospedagens/${slug}`);
    await expect(page.getByText(comment)).toBeVisible({ timeout: 20_000 });
    await tourist.dispose();
    await partner.dispose();
  });

  test("busca com filtro, favorito e novo roteiro", async ({ page, playwright, baseURL, isMobile }) => {
    const tourist = await apiSession(playwright, baseURL, TOURIST);
    const stays = (await (await tourist.get("/api/v1/accommodations", { params: { pageSize: 1, minRating: 4 } })).json()) as { data: { id: string; slug: string; name: string }[] };
    const stay = stays.data[0];
    if (!stay) throw new Error("Sem hospedagens publicadas");
    await tourist.delete(`/api/v1/favorites/accommodation/${stay.id}`);

    await loginInBrowser(page, TOURIST);
    await page.goto("/hospedagens?nota=4");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/nota=4/);

    await page.goto(`/hospedagens/${stay.slug}`);
    const save = page.getByRole("button", { name: `Salvar ${stay.name} nos favoritos` }).first();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("button", { name: `Remover ${stay.name} dos favoritos` }).first()).toBeVisible();

    await page.goto("/conta/favoritos");
    await expect(page.getByText(stay.name).first()).toBeVisible();
    const reservations = (await (await tourist.get("/api/v1/reservations", { params: { pageSize: 50 } })).json()) as { data: { listing: { slug: string }; status: string }[] };
    expect(reservations.data.filter((item) => item.listing.slug === stay.slug && item.status === "pending_payment")).toHaveLength(0);

    const title = `Roteiro E2E ${isMobile ? "mobile" : "desktop"} ${Date.now()}`;
    await page.goto("/conta/roteiros");
    await page.getByRole("button", { name: "Novo roteiro" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Novo roteiro" });
    await dialog.getByRole("textbox", { name: "Nome do roteiro" }).fill(title);
    await dialog.getByRole("button", { name: "Ida e volta" }).click();
    await page.getByRole("button", { name: "Ir para o próximo mês" }).first().click();
    const grid = page.getByRole("grid").first();
    await grid.getByRole("button", { name: /\b10 de / }).click();
    await grid.getByRole("button", { name: /\b12 de / }).click();
    await page.getByRole("button", { name: "Aplicar" }).click();
    await dialog.getByRole("button", { name: "Criar roteiro" }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 20_000 });

    await tourist.delete(`/api/v1/favorites/accommodation/${stay.id}`);
    await tourist.dispose();
  });
});
