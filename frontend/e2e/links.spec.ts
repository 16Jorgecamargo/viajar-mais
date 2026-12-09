import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const PASSWORD = "Viajar@2026";
const NOT_FOUND_MARKER = "NEXT_HTTP_ERROR_FALLBACK;404";

interface BrokenLink {
  href: string;
  status: number;
  foundOn: string;
}

async function firstSlug(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(`/api/v1/${path}`, { params: { pageSize: 1 } });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { data: { slug: string }[] };
  const slug = body.data[0]?.slug;
  if (!slug) throw new Error(`Sem registros em /api/v1/${path}`);
  return slug;
}

async function loginByApi(page: Page, email: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await page.request.post("/api/v1/auth/login", { data: { email, password: PASSWORD } });
    if (response.ok()) return;
    if (response.status() !== 429) throw new Error(`Falha ao entrar como ${email}: ${response.status()}`);
    await page.waitForTimeout(62_000);
  }
  throw new Error(`Limite de tentativas ao entrar como ${email}`);
}

async function collectLinks(page: Page, path: string, origin: string): Promise<string[]> {
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  expect(response?.status(), `página inicial ${path}`).toBeLessThan(400);
  await page.waitForLoadState("networkidle").catch(() => undefined);
  const hrefs = await page.$$eval("a[href]", (anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href));
  const internal = new Set<string>();
  for (const href of hrefs) {
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    if (url.origin !== origin) continue;
    url.hash = "";
    internal.add(`${url.pathname}${url.search}`);
  }
  return [...internal];
}

async function checkLinks(page: Page, sources: string[]): Promise<{ checked: number; broken: BrokenLink[] }> {
  const baseOrigin = new URL(test.info().project.use.baseURL ?? "http://localhost:3000").origin;
  const seen = new Map<string, string>();
  for (const source of sources) {
    for (const href of await collectLinks(page, source, baseOrigin)) {
      if (!seen.has(href)) seen.set(href, source);
    }
  }
  const broken: BrokenLink[] = [];
  for (const [href, foundOn] of seen) {
    const response = await page.request.get(href, { failOnStatusCode: false });
    const status = response.status();
    const contentType = response.headers()["content-type"] ?? "";
    const softNotFound = status === 200 && contentType.includes("text/html") && (await response.text()).includes(NOT_FOUND_MARKER);
    if (status === 404 || status >= 500 || softNotFound) broken.push({ href, status: softNotFound ? 404 : status, foundOn });
  }
  return { checked: seen.size, broken };
}

test.describe("integridade dos links internos", () => {
  test.skip(({ isMobile }) => isMobile, "Os links são os mesmos no desktop e no mobile");

  test("páginas públicas não apontam para rotas inexistentes", async ({ page, request }) => {
    const destination = await firstSlug(request, "destinations");
    const stay = await firstSlug(request, "accommodations");
    const experience = await firstSlug(request, "experiences");
    const sources = [
      "/",
      "/explorar",
      "/destinos",
      `/destinos/${destination}`,
      `/hospedagens/${stay}`,
      `/experiencias/${experience}`,
      "/blog",
      "/roteiros",
      "/seja-parceiro",
    ];
    const { checked, broken } = await checkLinks(page, sources);
    test.info().annotations.push({ type: "links verificados", description: String(checked) });
    expect(checked).toBeGreaterThan(20);
    expect(broken, JSON.stringify(broken, null, 2)).toEqual([]);
  });

  test("área do turista não aponta para rotas inexistentes", async ({ page }) => {
    await loginByApi(page, "turista@viajar.local");
    const { checked, broken } = await checkLinks(page, ["/conta"]);
    test.info().annotations.push({ type: "links verificados", description: String(checked) });
    expect(broken, JSON.stringify(broken, null, 2)).toEqual([]);
  });

  test("área do parceiro não aponta para rotas inexistentes", async ({ page }) => {
    await loginByApi(page, "hospedagem@viajar.local");
    const { checked, broken } = await checkLinks(page, ["/parceiro"]);
    test.info().annotations.push({ type: "links verificados", description: String(checked) });
    expect(broken, JSON.stringify(broken, null, 2)).toEqual([]);
  });

  test("área administrativa não aponta para rotas inexistentes", async ({ page }) => {
    await loginByApi(page, "admin@viajar.local");
    const { checked, broken } = await checkLinks(page, ["/admin"]);
    test.info().annotations.push({ type: "links verificados", description: String(checked) });
    expect(broken, JSON.stringify(broken, null, 2)).toEqual([]);
  });
});
