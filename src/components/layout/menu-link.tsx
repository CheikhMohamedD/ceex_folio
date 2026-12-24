"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type MenuLinkProps = {
  href: string;
  /** Début des adresses de cette section, sans préfixe de langue. */
  section: string;
  children: ReactNode;
};

/** Un onglet de l'en-tête, allumé sur sa section. */
export function MenuLink({ href, section, children }: MenuLinkProps) {
  const pathname = usePathname().replace(/^\/(?:fr|en)(?=\/|$)/, "") || "/";
  const current =
    pathname === section ||
    pathname.startsWith(`${section}/`) ||
    (section === "/metiers" && pathname === "/");
  return (
    <Link href={href} aria-current={current ? "page" : undefined} data-sound="page">
      {children}
    </Link>
  );
}
