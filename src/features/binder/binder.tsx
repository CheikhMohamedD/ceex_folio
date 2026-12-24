"use client";

import { clsx } from "clsx";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ProjectPicture } from "@/components/game/project-picture";
import { still } from "@/components/game/sprite";
import type { Outfit } from "@/content/craft-slugs";
import type { FolderTone } from "@/content/projects/registry";
import { isPhone } from "@/lib/game/environment";
import { liftFolder, takeClosed } from "@/lib/game/folder-place";
import { motion } from "@/lib/game/motion";
import { play } from "@/lib/game/sound";

export type BinderFolder = {
  slug: string;
  href: string;
  name: string;
  type: string;
  summary: string;
  tone: FolderTone;
  icon: ReactNode;
  outfit: Outfit | "explo";
  pose: number;
  figure?: { value: string; label: string };
  pictures: readonly string[];
  crafts: string[];
};

export type BinderFilter = { slug: string; name: string; count: number };

type BinderProps = {
  /** Identifiant du titre, qui nomme l'écran. */
  titleId?: string;
  title: string;
  folders: BinderFolder[];
  filters?: BinderFilter[];
  copy: { binder: string; filter?: string };
  /** À côté du titre, quand il n'y a pas de filtres. */
  aside?: ReactNode;
};

const TILTS = [-3, 2, -1.5];

/**
 * Le classeur : des dossiers de carton empilés, onglets décalés, vus d'en haut. Celui
 * qu'on vise se soulève et son combattant dépasse. La pile se resserre pour tenir dans
 * l'écran ; un métier de l'index fait ressortir ses dossiers.
 */
export function Binder({
  titleId = "titre-projets",
  title,
  folders,
  filters = [],
  copy,
  aside,
}: BinderProps) {
  const pile = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const count = folders.length;

  const fit = useCallback(() => {
    const element = pile.current;
    if (!element?.getClientRects().length) return;
    const phone = isPhone();
    const top = element.getBoundingClientRect().top + (phone ? window.scrollY : 0);
    const room = phone
      ? Math.max(430, window.innerHeight - top - 96)
      : window.innerHeight - top - 50;
    const step = Math.max(50, Math.min(phone ? 84 : 118, (room - 62) / (count + 0.25)));
    element.style.setProperty("--pas", `${step}px`);
    element.style.height = `${46 + step * (count + 0.25)}px`;
  }, [count]);

  useEffect(() => {
    fit();
    window.addEventListener("resize", fit);
    const closed = takeClosed();
    if (closed) {
      pile.current
        ?.querySelector<HTMLElement>(`[data-folder="${closed}"]`)
        ?.focus({ preventScroll: true });
      return () => window.removeEventListener("resize", fit);
    }
    motion()?.fromTo(
      pile.current?.querySelectorAll(".dos") ?? [],
      { y: (index: number) => 60 + index * 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.42,
        stagger: 0.035,
        ease: "back.out(1.3)",
        clearProps: "transform,opacity",
      },
    );
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  return (
    <>
      <header>
        <h1 id={titleId}>{title}</h1>
        {aside}
        {filters.length > 0 ? (
          <div className="index" role="group" aria-label={copy.filter}>
            {filters.map((item) => (
              <button
                key={item.slug}
                type="button"
                data-n
                aria-pressed={filter === item.slug}
                onClick={() => setFilter(filter === item.slug ? null : item.slug)}
              >
                <b>{item.count}</b>
                {item.name}
              </button>
            ))}
          </div>
        ) : null}
      </header>
      <nav
        ref={pile}
        className={clsx("pile", filter && "filtre")}
        aria-label={copy.binder}
        style={{ "--n1": Math.max(1, count - 1) } as CSSProperties}
      >
        {folders.map((folder, index) => (
          <Link
            key={folder.slug}
            href={folder.href}
            data-n
            data-sound="ouvre"
            data-folder={folder.slug}
            onClick={(event) => {
              const front = event.currentTarget.querySelector(".dos-f");
              if (front) liftFolder(folder.slug, front.getBoundingClientRect().top);
            }}
            className={clsx(
              `dos t-${folder.tone}`,
              filter && folder.crafts.includes(filter) && "oui",
            )}
            style={{ "--k": index } as CSSProperties}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") play("souleve", { volume: 0.8 });
            }}
          >
            <span className="ch une dos-c" style={still(folder.outfit, folder.pose)} aria-hidden />
            <span className="ong">
              {folder.icon}
              <b>{folder.name}</b>
            </span>
            <span className="dos-f">
              <span className="dos-t">
                <b>{folder.type}</b> {folder.summary}
              </span>
              <span className="dos-v" aria-hidden>
                {folder.pictures.map((picture, i) => (
                  <span key={picture} style={{ "--r": `${TILTS[i]}deg` } as CSSProperties}>
                    <ProjectPicture name={picture} alt="" />
                  </span>
                ))}
              </span>
              {folder.figure ? (
                <span className="dos-n">
                  <b>{folder.figure.value}</b>
                  {folder.figure.label}
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}
