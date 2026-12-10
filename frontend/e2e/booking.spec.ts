import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const TOURIST = "turista@viajar.local";
const STAY_SLUG = "chale-da-geada";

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

async function login(page: Page, next: string) {
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  await page.getByRole("textbox", { name: "E-mail" }).fill(TOURIST);
  await page.getByRole("textbox", { name: "Senha" }).fill(PASSWORD);
  const submit = page.getByRole("button", { name: "Entrar", exact: true });
  const rateLimited = page.getByText("Muitas tentativas seguidas", { exact: false });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await submit.click();
    const outcome = await Promise.race([
      page.waitForURL((url) => !url.pathname.startsWith("/entrar")).then(() => "ok" as const),
      rateLimited.waitFor({ state: "visible" }).then(() => "limited" as const),
    ]);
    if (outcome === "ok") return;
    await page.waitForTimeout(62_000);
  }
}

function isoDay(offset: number): string {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function findFreeStay(request: APIRequestContext): Promise<{ unitId: string; checkIn: string; checkOut: string }> {
  const detail = await (await request.get(`/api/v1/accommodations/${STAY_SLUG}`)).json();
  const unitId: string = detail.units[0].id;
  const from = isoDay(30);
  const to = isoDay(230);
  const calendar = await (await request.get(`/api/v1/accommodations/${STAY_SLUG}/availability`, { params: { unitId, from, to } })).json();
  const days: { date: string; availableUnits: number; closed: boolean }[] = calendar.days;
  const open = (index: number) => days[index] && !days[index].closed && days[index].availableUnits > 0;
  const candidates = days.map((_, index) => index).filter((index) => open(index) && open(index + 1));
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  if (pick === undefined) throw new Error("Nenhuma data livre no calendário do Chalé da Geada");
  return { unitId, checkIn: days[pick]!.date, checkOut: isoDay(30 + pick + 2) };
}

async function reserveFromPanel(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Revisar e reservar" }).click();
  }
  const reserve = page.getByRole("button", { name: "Reservar", exact: true });
  await expect(reserve).toBeEnabled({ timeout: 20_000 });
  await reserve.click();
  await page.waitForURL(/\/reservar\/VJ-[A-Z0-9]{6}$/);
}

test.describe("Fluxos de reserva do turista", () => {
  test("Fluxo 2: hospedagem com recusa, aprovação e comprovante; Fluxo 4: cancelamento com prévia", async ({ page, request, isMobile }) => {
    const stay = await findFreeStay(request);
    const target = `/hospedagens/${STAY_SLUG}?unit=${stay.unitId}&checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=2`;
    await login(page, target);
    await page.waitForURL(`**/hospedagens/${STAY_SLUG}**`);
    if (!isMobile) await expect(page.getByText("Total").first()).toBeVisible({ timeout: 20_000 });
    await reserveFromPanel(page, isMobile);

    await expect(page.getByRole("timer")).toBeVisible();
    await fillNewCard(page, DECLINED_CARD);
    await page.getByRole("button", { name: /^Pagar R\$/ }).click();
    await expect(page.getByText("Pagamento recusado.", { exact: false })).toBeVisible();

    await fillNewCard(page, APPROVED_CARD);
    await page.getByRole("button", { name: /Tentar pagar de novo|^Pagar R\$/ }).click();
    await expect(page.getByRole("heading", { name: "Reserva confirmada!" })).toBeVisible();
    const code = page.url().split("/").pop()!;

    await page.getByRole("link", { name: "Ver comprovante" }).click();
    await page.waitForURL(`**/conta/reservas/${code}**`);
    await expect(page.getByRole("heading", { name: "Comprovante de reserva" })).toBeVisible();
    await expect(page.getByText("não é nota fiscal", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir comprovante" })).toBeVisible();

    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Você recebe")).toBeVisible();
    await dialog.getByRole("textbox", { name: /Motivo do cancelamento/ }).fill("Mudança de planos no teste automatizado");
    await dialog.getByRole("button", { name: "Confirmar cancelamento" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Reserva cancelada").first()).toBeVisible();
  });

  test("Fluxo 3: experiência por sessão com pagamento via Pix", async ({ page, request, isMobile }) => {
    const list = await (await request.get("/api/v1/experiences", { params: { pageSize: 20 } })).json();
    let slug: string | null = null;
    let sessionId: string | null = null;
    for (const card of list.data as { slug: string }[]) {
      const detail = await (await request.get(`/api/v1/experiences/${card.slug}`)).json();
      const session = (detail.sessions as { id: string; seatsLeft: number; startsAt: string }[]).find(
        (entry) => entry.seatsLeft >= 1 && Date.parse(entry.startsAt) > Date.now() + 86_400_000,
      );
      if (session) {
        slug = card.slug;
        sessionId = session.id;
        break;
      }
    }
    expect(slug, "uma experiência com sessão aberta").not.toBeNull();

    await login(page, `/experiencias/${slug}?session=${sessionId}&participants=1`);
    await page.waitForURL(`**/experiencias/${slug}**`);
    await reserveFromPanel(page, isMobile);

    await page.getByRole("radio", { name: /Pix/ }).click();
    await page.getByRole("button", { name: /^Pagar R\$/ }).click();
    await expect(page.getByRole("heading", { name: "Reserva confirmada!" })).toBeVisible();

    await page.getByRole("main").getByRole("link", { name: "Minhas reservas" }).click();
    await page.waitForURL("**/conta/reservas");
    await expect(page.getByText("Confirmada").first()).toBeVisible();
  });
});
