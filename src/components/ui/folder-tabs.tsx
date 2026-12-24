"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { clsx } from "clsx";
import { categoryClass, type Category } from "@/lib/design/categories";

const PANEL = "border-t-4 border-(--or) bg-sheet p-4 sm:p-6";

export type FolderTab = {
  id: string;
  label: string;
  count?: number;
  /** Liseré de 4 px de la couleur de catégorie sur l'onglet au repos. */
  category?: Category;
};

type FolderTabsProps = {
  /** Nom accessible de la liste d'onglets. */
  label: string;
  tabs: FolderTab[];
  defaultTab?: string;
  className?: string;
  panels: Record<string, ReactNode>;
};

/**
 * Onglets de dossier : motif « tabs » de l'APG WAI-ARIA. Flèches gauche et droite,
 * Début et Fin pour se déplacer ; l'onglet actif passe à l'or, comme celui
 * d'un dossier ouvert. Sur mobile, la rangée défile.
 */
export function FolderTabs({ label, tabs, panels, defaultTab, className }: FolderTabsProps) {
  const baseId = useId();
  const [active, setActive] = useState(defaultTab ?? tabs[0]?.id);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;

    event.preventDefault();
    const tab = tabs[next];
    if (!tab) return;
    setActive(tab.id);
    refs.current[next]?.focus();
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-4 pt-1 [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-onglet-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panneau-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={clsx(
                categoryClass(tab.category),
                "folder-tab",
                selected ? "z-10 bg-(--or) text-(--encre)" : "bg-kraft",
                !selected && tab.category && "shadow-[inset_0_4px_0_var(--cat)]",
              )}
            >
              {tab.label}
              {tab.count === undefined ? null : (
                <span
                  className={clsx("font-mono text-xs font-medium", selected && "text-(--encre)")}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panneau-${tab.id}`}
          aria-labelledby={`${baseId}-onglet-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className={PANEL}
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
