"use client";

import { clsx } from "clsx";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { isPhone, reducedMotion } from "@/lib/game/environment";
import { drag } from "@/lib/game/gesture";
import { play } from "@/lib/game/sound";
import { Icon, type CoulissesIcon } from "./icon";
import { notifyCommands } from "./commands";

export type JournalEntry = {
  id: string;
  /** Crème : à faire. Bleu : en attente. Or : fait. */
  tone: "dispo" | "verrou" | "fait";
  /** Pastille octogonale, réservée à ce qui domine la liste. */
  boss?: boolean;
  icon: CoulissesIcon;
  title: string;
  /** Marquée d'une boussole : celle que l'on suit. */
  followed?: boolean;
  notes?: ReadonlyArray<{ text: string; late?: boolean }>;
  value?: { text: string; unit?: string };
  detail: ReactNode;
};

export type JournalGroup = {
  key: string;
  title: string;
  note?: string;
  entries: readonly JournalEntry[];
};

export type JournalCopy = Record<"search" | "close" | "none" | "list" | "choose" | "reset", string>;

type JournalProps = {
  title: string;
  groups: readonly JournalGroup[];
  copy: JournalCopy;
  /** Onglets, à côté du titre. */
  tabs?: ReactNode;
  /** Boutons, après la recherche. */
  tools?: ReactNode;
  /** Chapitres, à gauche. */
  chapters: ReactNode;
  /** Au-dessus de la liste : une barre de progression, des chiffres. */
  banner?: ReactNode;
  /** Rien à lister : quoi faire. */
  empty: ReactNode;
  /** La ligne ouverte en arrivant par un lien. */
  initial?: string;
};

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const matches = (entry: JournalEntry, query: string) =>
  plain([entry.title, ...(entry.notes ?? []).map((note) => note.text)].join(" ")).includes(query);

/**
 * Le journal de La Boussole : chapitres à gauche, liste au centre, fiche de papier à droite.
 * Au téléphone, la fiche monte du bas et se referme en la tirant.
 */
export function Journal({
  title,
  groups,
  copy,
  tabs,
  tools,
  chapters,
  banner,
  empty,
  initial,
}: JournalProps) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string | null>(initial ?? null);
  const [open, setOpen] = useState(Boolean(initial));
  const list = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLElement>(null);

  const wanted = plain(query.trim());
  const shown = groups
    .filter((group) => group.entries.length > 0)
    .map((group, index) => ({
      ...group,
      index,
      entries: wanted ? group.entries.filter((entry) => matches(entry, wanted)) : group.entries,
    }))
    .filter((group) => group.entries.length > 0);
  const flat = shown.flatMap((group) => group.entries);
  const selected = flat.find((entry) => entry.id === chosen) ?? flat[0];
  const selectedId = selected?.id;

  // Le curseur d'or glisse jusqu'à la ligne choisie.
  useLayoutEffect(() => {
    const bar = cursor.current;
    const row = list.current?.querySelector<HTMLElement>('.jq[aria-current="true"]');
    if (!bar) return;
    bar.style.opacity = row ? "1" : "0";
    if (!row) return;
    const place = () => {
      bar.style.transform = `translateY(${row.offsetTop}px)`;
      bar.style.height = `${row.offsetHeight}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [selectedId, query, groups]);

  useEffect(() => {
    notifyCommands();
    const page = sheet.current?.querySelector<HTMLElement>(".parch-c");
    if (!page) return;
    page.scrollTop = 0;
    if (reducedMotion()) return;
    [...page.children].forEach((child, index) => {
      child.animate(
        [
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 250,
          delay: index * 25,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        },
      );
    });
  }, [selectedId]);

  const close = useCallback(() => setOpen(false), []);

  // Au doigt, la fiche se tire vers le bas ; elle suit la main.
  useEffect(() => {
    const element = sheet.current;
    if (!element) return;
    return drag(element, {
      axis: "y",
      mouse: false,
      accepts: (_target, direction) => isPhone() && direction > 0,
      span: () => element.offsetHeight,
      onStart: () => (element.style.transition = "none"),
      onMove: (distance) => (element.style.transform = `translateY(${Math.max(0, distance)}px)`),
      onEnd: (_outcome, distance, speed) => {
        element.style.transition = "";
        element.style.transform = "";
        if (distance > element.offsetHeight * 0.28 || (speed > 0.5 && distance > 20)) {
          play("ferme");
          close();
        }
      },
    });
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]") || !isPhone()) return;
      event.stopPropagation();
      close();
      list.current?.querySelector<HTMLElement>('.jq[aria-current="true"]')?.focus();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, close]);

  // Au clavier, viser une ligne suffit à la lire ; Entrée passe à la fiche.
  const onFocus = (id: string) => {
    if (document.documentElement.classList.contains("clavier")) setChosen(id);
  };

  return (
    <main className="ecran jr" id="contenu">
      <div className="jr-haut">
        <h1>{title}</h1>
        {tabs}
        <div className="jr-outils">
          <label className="quete-q">
            <Icon name="search" />
            <input
              type="search"
              value={query}
              placeholder={copy.search}
              aria-label={copy.search}
              autoComplete="off"
              data-key="/"
              data-hint={copy.search}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setQuery("");
                  event.currentTarget.blur();
                }
              }}
            />
          </label>
          {tools}
        </div>
      </div>
      {chapters}
      <div className="jr-liste" ref={list} role="group" aria-label={copy.list}>
        {banner}
        {flat.length === 0 ? (
          <div className="jr-vide">
            {wanted ? (
              <>
                <p>{copy.none}</p>
                <button type="button" className="btn" onClick={() => setQuery("")}>
                  {copy.reset}
                </button>
              </>
            ) : (
              empty
            )}
          </div>
        ) : (
          <i className="curseur" ref={cursor} aria-hidden="true" />
        )}
        {shown.map((group) => (
          <section key={group.key} aria-labelledby={`groupe-${group.key}`}>
            <h2 className="jch" id={`groupe-${group.key}`}>
              <span aria-hidden="true">{String(group.index + 1).padStart(2, "0")}</span>
              <b>{group.title}</b>
              {group.note ? <small>{group.note}</small> : null}
            </h2>
            {group.entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={clsx("jq", entry.tone)}
                aria-current={entry.id === selectedId ? "true" : undefined}
                onFocus={() => onFocus(entry.id)}
                onClick={(event) => {
                  setChosen(entry.id);
                  if (isPhone()) setOpen(true);
                  // Entrée (un clic sans souris) passe de la ligne à ses actions.
                  else if (event.detail === 0) {
                    sheet.current?.querySelector<HTMLElement>(".pied-p :is(button, a)")?.focus();
                  }
                }}
              >
                <span className={clsx("mq", entry.tone, entry.boss && "boss")} aria-hidden="true">
                  <Icon name={entry.icon} />
                </span>
                <span>
                  <span className="n">
                    {entry.followed ? <Icon name="compass" /> : null}
                    {entry.title}
                  </span>
                  <small>
                    {(entry.notes ?? []).map((note) =>
                      note.late ? (
                        <em key={note.text} className="tard">
                          {note.text}
                        </em>
                      ) : (
                        <span key={note.text}>{note.text}</span>
                      ),
                    )}
                  </small>
                </span>
                {entry.value ? (
                  <span className="x">
                    {entry.value.text}
                    {entry.value.unit ? <small>{entry.value.unit}</small> : null}
                  </span>
                ) : (
                  <span />
                )}
              </button>
            ))}
          </section>
        ))}
      </div>
      <aside
        className={clsx("parch sur-papier", open && selected && "ouverte")}
        ref={sheet}
        aria-label={selected?.title ?? copy.list}
      >
        <button
          type="button"
          className="parch-x"
          aria-label={copy.close}
          data-sound="ferme"
          onClick={close}
        >
          <Icon name="x" />
        </button>
        {selected ? (
          <div className="parch-e" key={selected.id}>
            {selected.detail}
          </div>
        ) : (
          <div className="parch-c vide-p">
            <p>{copy.choose}</p>
          </div>
        )}
      </aside>
    </main>
  );
}
