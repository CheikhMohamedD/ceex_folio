import { readFile } from "node:fs/promises";
import path from "node:path";

const FONTS_DIR = path.join(process.cwd(), "src/app/fonts/og");

const HERO = path.join(process.cwd(), "assets/partage/cheikh.png");

/** Les deux polices et Cheikh, lus sur le disque au moment de dessiner une image de partage. */
export async function loadShareAssets() {
  const [display, text, hero] = await Promise.all([
    readFile(path.join(FONTS_DIR, "anton-400.ttf")),
    readFile(path.join(FONTS_DIR, "archivo-600.ttf")),
    readFile(HERO),
  ]);
  const fonts = [
    { name: "Anton", data: display, weight: 400 as const, style: "normal" as const },
    { name: "Archivo", data: text, weight: 600 as const, style: "normal" as const },
  ];
  return { fonts, hero: `data:image/png;base64,${hero.toString("base64")}` };
}
