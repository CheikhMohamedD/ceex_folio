import { readFile } from "node:fs/promises";
import path from "node:path";
import { toSaveFile } from "@/lib/compass-game/state";
import { ownerFromHeaders } from "@/server/auth";
import { loadGame } from "@/server/repositories/compass-game.repo";

/**
 * Les deux adresses privées du jeu. Leur nom contient un point : le proxy les laisse passer,
 * la session se vérifie donc ici. Sans propriétaire, elles n'existent pas (404).
 */
const missing = () => new Response(null, { status: 404 });

/** La sauvegarde à garder chez soi. */
export async function downloadGame(request: Request): Promise<Response> {
  if (!(await ownerFromHeaders(request.headers))) return missing();
  const now = new Date();
  return new Response(JSON.stringify(toSaveFile(await loadGame(), now), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="la-boussole-${now.toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}

const IMAGES = path.join(process.cwd(), "assets/boussole");
const IMAGE = /^(?:(?:hd|jeu)\/)?[a-z]+\.webp$/;

/** Les illustrations du jeu, hors de public/. */
export async function compassImage(request: Request, name: string): Promise<Response> {
  if (!IMAGE.test(name) || !(await ownerFromHeaders(request.headers))) return missing();
  try {
    const file = await readFile(path.join(IMAGES, name));
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=604800" },
    });
  } catch {
    return missing();
  }
}
