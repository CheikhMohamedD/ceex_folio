import { readFile } from "node:fs/promises";
import path from "node:path";

const FONTS_DIR = path.join(process.cwd(), "src/app/fonts/og");

/** Les deux polices des images de partage, lues sur le disque au moment de les dessiner. */
export async function loadShareFonts() {
  const [display, mono] = await Promise.all([
    readFile(path.join(FONTS_DIR, "space-grotesk-700.ttf")),
    readFile(path.join(FONTS_DIR, "ibm-plex-mono-500.ttf")),
  ]);
  return [
    { name: "Space Grotesk", data: display, weight: 700 as const, style: "normal" as const },
    { name: "IBM Plex Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
}
