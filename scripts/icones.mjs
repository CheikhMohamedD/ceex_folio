#!/usr/bin/env node
/**
 * Dessine le favicon et les icônes du site à partir du logo (src/lib/design/logo.ts).
 *
 *   node scripts/icones.mjs
 *
 * À relancer quand le logo change. Les fichiers produits sont versionnés ; les tests vérifient
 * qu'ils correspondent au logo et que le site les sert.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { LOGO } from "../src/lib/design/logo.ts";

const APP = "src/app";
const PUBLIC = "public/icones";

/**
 * `radius` : 0 pour une icône que le système découpe lui-même (iOS, Android). `scale` : la taille
 * des lettres ; à 0,87, leur carré tient dans le cercle de sécurité d'une icône « maskable », dont
 * le rayon vaut 40 % du côté. `initials` : « CF » au lieu du nom, pour le favicon.
 */
function svg({ radius = LOGO.radius, scale = 1, initials = false } = {}) {
  const { size, tile, cream, gold } = LOGO;
  const [first, second] = initials ? [LOGO.c, LOGO.f] : [LOGO.ceex, LOGO.folio];
  const letters = `<path fill="${cream}" d="${first}" />\n  <path fill="${gold}" d="${second}" />`;
  const margin = Math.round((size * (1 - scale)) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${tile}" />
  ${scale === 1 ? letters : `<g transform="translate(${margin} ${margin}) scale(${scale})">${letters}</g>`}
</svg>
`;
}

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
});

/** Une page neuve par taille : photographiée juste après un redimensionnement, elle se répète. */
async function png(size, drawing) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${drawing}`,
  );
  const image = await page.screenshot({ omitBackground: true });
  await page.close();
  return image;
}

/** Un .ico est une table d'images : ici des PNG, que tous les navigateurs actuels lisent. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + 16 * index;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(data.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map(({ data }) => data)]);
}

function save(file, data) {
  writeFileSync(file, data);
  console.log(`${file} : ${(data.length / 1024).toFixed(1)} Ko`);
}

mkdirSync(PUBLIC, { recursive: true });
const logo = svg();
const favicon = svg({ initials: true });
save(`${APP}/icon.svg`, favicon);
const small = [];
for (const size of [16, 32, 48]) small.push({ size, data: await png(size, favicon) });
save(`${APP}/favicon.ico`, ico(small));
save(`${APP}/apple-icon.png`, await png(180, svg({ radius: 0 })));
save(`${PUBLIC}/icone-192.png`, await png(192, logo));
save(`${PUBLIC}/icone-512.png`, await png(512, logo));
save(`${PUBLIC}/icone-maskable-512.png`, await png(512, svg({ radius: 0, scale: 0.87 })));
await browser.close();
