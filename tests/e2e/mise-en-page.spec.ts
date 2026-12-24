import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/en",
  "/metiers/full-stack",
  "/en/metiers/creative-director",
  "/projets",
  "/projets/seetkofii",
  "/en/projets/ferme-jambar",
  "/contact",
  "/contact/parcours",
  "/en/contact/parcours",
  "/contact/merci",
  "/services",
  "/services/application-mobile",
  "/blog",
  "/colophon",
];

for (const path of PAGES) {
  test.describe(path, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem("ceex-charge", "1"));
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
    });

    test("aucun défilement horizontal", async ({ page }) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("aucun texte visible sous 12 px", async ({ page }) => {
      const tooSmall = await page.evaluate(() => {
        const found: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent?.trim();
          const element = walker.currentNode.parentElement;
          if (!text || !element) continue;
          if (element.closest("[aria-hidden='true'], [hidden], .sr-only, script, style")) continue;
          if (element.getClientRects().length === 0) continue;
          const size = Number.parseFloat(getComputedStyle(element).fontSize);
          if (size < 12) found.push(`${size}px : « ${text.slice(0, 40)} »`);
        }
        return found;
      });
      expect(tooSmall).toEqual([]);
    });

    test("au doigt, chaque cible répond sur 44 × 44 px", async ({ page, isMobile }) => {
      test.skip(!isMobile, "À la souris, 24 px suffisent (WCAG 2.5.8, vérifié par axe).");
      const small = await page.evaluate(async () => {
        const found: string[] = [];
        // La zone qui répond peut dépasser le dessin : on touche les quatre bords du carré de 44 px.
        for (const target of document.querySelectorAll<HTMLElement>("a, button, [role='tab']")) {
          // Un lien au fil du texte est exempté ; dans une fiche, toute la carte est la cible.
          // Le lien d'évitement ne sert qu'au clavier.
          if (target.closest(".saut, article, [inert], .sr-only, p, [aria-hidden='true']"))
            continue;
          if (target.getClientRects().length === 0) continue;
          target.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
          const box = target.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) continue;
          const { clientWidth, clientHeight } = document.documentElement;
          const answers = (x: number, y: number) => {
            // Au ras de l'écran, le doigt ne va pas plus loin que le bord.
            const hit = document.elementFromPoint(
              Math.min(Math.max(x, 1), clientWidth - 1),
              Math.min(Math.max(y, 1), clientHeight - 1),
            );
            return hit !== null && (target.contains(hit) || hit.contains(target));
          };
          const x = box.left + box.width / 2;
          const y = box.top + box.height / 2;
          // Recouverte par un dossier ouvert, une cible n'en est pas une.
          if (!answers(x, y)) continue;
          const wide = box.width >= 44 || (answers(x - 21, y) && answers(x + 21, y));
          const high = box.height >= 44 || (answers(x, y - 21) && answers(x, y + 21));
          if (!wide || !high) {
            const name = target.getAttribute("aria-label") ?? target.textContent?.trim() ?? "";
            found.push(`${Math.round(box.width)}×${Math.round(box.height)} : ${name.slice(0, 40)}`);
          }
        }
        return found;
      });
      expect(small).toEqual([]);
    });
  });
}
