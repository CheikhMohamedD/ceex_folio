import { expect, test } from "@playwright/test";

// Indépendant de l'écran et du thème : une seule configuration suffit.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "1440-clair", "Indépendant de l'écran et du thème.");
});

test("chaque version déclare les deux langues et x-default", async ({ page }) => {
  for (const path of ["/", "/en", "/projets/seetkofii", "/en/services/site-web"]) {
    await page.goto(path);
    const links = page.locator('link[rel="alternate"][hreflang]');
    const hreflangs = await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("hreflang")),
    );
    expect(hreflangs.sort(), path).toEqual(["en", "fr", "x-default"]);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  }
});

test("l'accueil décrit une seule personne en données structurées", async ({ page }) => {
  await page.goto("/");
  const json = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(json ?? "{}") as { "@type": string; mainEntity: { "@type": string } };
  expect(data["@type"]).toBe("ProfilePage");
  expect(data.mainEntity["@type"]).toBe("Person");
});

test("chaque page partagée a son image", async ({ page, request }) => {
  for (const path of ["/", "/en", "/projets/seetkofii", "/en/projets/seetkofii"]) {
    await page.goto(path);
    const url = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    const response = await request.get(new URL(url ?? "").pathname);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toBe("image/png");
  }
});

test("le plan du site, robots.txt et le flux RSS répondent", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("/projets/seetkofii");

  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /coulisses");

  for (const feed of ["/blog/rss.xml", "/en/blog/rss.xml"]) {
    const response = await request.get(feed);
    expect(response.status(), feed).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/rss+xml");
  }
});

test("le favicon, l'icône Apple et le manifeste répondent", async ({ page, request }) => {
  await page.goto("/");
  for (const rel of ["icon", "apple-touch-icon", "manifest"]) {
    for (const link of await page.locator(`link[rel="${rel}"]`).all()) {
      const href = (await link.getAttribute("href")) ?? "";
      expect((await request.get(href)).status(), href).toBe(200);
    }
    expect(await page.locator(`link[rel="${rel}"]`).count(), rel).toBeGreaterThan(0);
  }

  const response = await request.get("/manifest.webmanifest");
  expect(response.headers()["content-type"]).toContain("application/manifest+json");
  const manifest = (await response.json()) as {
    name: string;
    start_url: string;
    display: string;
    icons: { src: string; sizes: string; type: string; purpose?: string }[];
  };
  expect(manifest).toMatchObject({
    short_name: "CEEXFolio",
    start_url: "/",
    display: "standalone",
  });
  expect(manifest.icons.map(({ sizes, purpose }) => `${sizes} ${purpose ?? "any"}`)).toEqual([
    "192x192 any",
    "512x512 any",
    "512x512 maskable",
  ]);
  for (const { src, type } of manifest.icons) {
    const icon = await request.get(src);
    expect(icon.status(), src).toBe(200);
    expect(icon.headers()["content-type"], src).toBe(type);
  }
});

test("le français n'a pas de préfixe : /fr renvoie vers la racine", async ({ request }) => {
  const response = await request.get("/fr/projets/seetkofii", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/projets\/seetkofii$/);
});
