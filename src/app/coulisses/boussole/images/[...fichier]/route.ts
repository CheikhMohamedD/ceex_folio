import { compassImage } from "@/features/compass-game/routes";

/** Les illustrations de la Boussole, pour le propriétaire seulement. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/coulisses/boussole/images/[...fichier]">,
) {
  const { fichier } = await params;
  return compassImage(request, fichier.join("/"));
}
