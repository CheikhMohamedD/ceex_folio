import { clsx } from "clsx";
import type { ReactNode } from "react";

type MastheadProps = {
  /** À gauche : le site et la rubrique. */
  start: ReactNode;
  /** À droite : dossier, numéro, catégorie, année. */
  end?: ReactNode;
  className?: string;
};

/**
 * Bandeau éditorial : une ligne d'information en tête des pages à lire (la mer s'y retire).
 * clsx et non cn : la page de panne l'emporte dans le navigateur, sans tailwind-merge.
 */
export function Masthead({ start, end, className }: MastheadProps) {
  return (
    <div
      data-reading
      className={clsx(
        "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-rule pb-2.5 meta",
        className,
      )}
    >
      <span>{start}</span>
      {end ? <div className="text-ink-soft">{end}</div> : null}
    </div>
  );
}
