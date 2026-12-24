"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { FolderTone } from "@/content/projects/registry";
import { motion } from "@/lib/game/motion";

export type Divider = {
  id: string;
  title: string;
  icon: ReactNode;
  tone: FolderTone;
  intro: string;
  content: ReactNode;
};

type DividersProps = {
  /** Le titre de l'écran et sa phrase, au-dessus des intercalaires. */
  heading: ReactNode;
  label: string;
  dividers: Divider[];
};

/**
 * Un menu d'intercalaires : la fiche suit celui qu'on vise, aux flèches comme au doigt.
 * L'adresse (#mesures) ouvre directement une fiche. Sans JavaScript, tout est l'un sous l'autre.
 */
export function Dividers({ heading, label, dividers }: DividersProps) {
  const [current, setCurrent] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLElement>(null);
  const linked = useRef<string | null>(null);
  const first = dividers[0]!.id;
  const tone = dividers.find(({ id }) => id === current)?.tone ?? dividers[0]!.tone;

  useEffect(() => {
    const open = () => {
      const asked = window.location.hash.slice(1);
      const known = dividers.some(({ id }) => id === asked);
      linked.current = known ? asked : null;
      setCurrent(known ? asked : first);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [dividers, first]);

  // Le navigateur a visé la fiche avant que les autres se replient : on y revient.
  useLayoutEffect(() => {
    if (!linked.current || linked.current !== current) return;
    document.getElementById(linked.current)?.scrollIntoView({ block: "start" });
    linked.current = null;
  }, [current]);

  // Au téléphone, les onglets défilent : celui qui est ouvert vient au milieu.
  useEffect(() => {
    const nav = menu.current;
    const tab = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !tab) return;
    nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [current]);

  function choose(id: string) {
    if (id === current) return;
    setCurrent(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
    panel.current?.scrollTo({ top: 0 });
    motion()?.fromTo(
      panel.current,
      { x: 26, opacity: 0.2 },
      { x: 0, opacity: 1, duration: 0.22, ease: "power3.out", clearProps: "transform,opacity" },
    );
  }

  return (
    <>
      <div className="int-m">
        {heading}
        <nav ref={menu} aria-label={label}>
          {dividers.map(({ id, title, icon, tone }) => (
            <a
              key={id}
              id={`onglet-${id}`}
              href={`#${id}`}
              data-right="fiche"
              className={`int t-${tone}`}
              aria-current={(current ?? first) === id ? "true" : undefined}
              data-n
              data-sound="page"
              onClick={(event) => {
                event.preventDefault();
                choose(id);
              }}
              onFocus={() => choose(id)}
            >
              {icon}
              {title}
            </a>
          ))}
        </nav>
      </div>
      {/* La fiche défile seule : elle prend le focus, puis haut et bas la font défiler. */}
      <div
        ref={panel}
        id="fiche"
        data-left={`onglet-${current ?? first}`}
        className={`int-f t-${tone}`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-labelledby={`${current ?? first}-titre`}
        data-n
        data-scroll
      >
        {dividers.map(({ id, title, tone, intro, content }) => (
          <section
            key={id}
            id={id}
            className={`t-${tone}`}
            aria-labelledby={`${id}-titre`}
            hidden={current !== null && current !== id}
          >
            <h2 id={`${id}-titre`}>{title}</h2>
            <p className="int-i">{intro}</p>
            {content}
          </section>
        ))}
      </div>
    </>
  );
}
