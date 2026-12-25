import { downloadGame } from "@/features/compass-game/routes";

/** La partie entière, à télécharger. */
export async function GET(request: Request) {
  return downloadGame(request);
}
