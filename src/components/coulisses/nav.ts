import type { Route } from "next";
import type { CoulissesIcon } from "./icon";

export type PostKey = "dashboard" | "requests" | "cheikh" | "notebooks" | "compass";

/** Les postes des Coulisses, dans l'ordre des touches 1 à 5. */
export const POSTS: ReadonlyArray<{ key: PostKey; href: Route; icon: CoulissesIcon }> = [
  { key: "dashboard", href: "/coulisses", icon: "radar" },
  { key: "requests", href: "/coulisses/demandes", icon: "mail" },
  { key: "cheikh", href: "/coulisses/cheikh-2-0", icon: "user-star" },
  { key: "notebooks", href: "/coulisses/boussole/projets", icon: "notebook" },
  { key: "compass", href: "/coulisses/boussole", icon: "compass" },
];

/** Le poste ouvert, d'après l'adresse. Les carnets vivent sous /boussole. */
export function currentPost(pathname: string): PostKey {
  const path = pathname.replace(/^\/fr(?=\/|$)/, "");
  if (path.startsWith("/coulisses/boussole/")) return "notebooks";
  return (
    POSTS.find((post) => post.href !== "/coulisses" && path.startsWith(post.href))?.key ??
    "dashboard"
  );
}
