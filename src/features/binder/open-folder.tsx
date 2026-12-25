"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { setCommands, type Command } from "@/lib/game/commands";
import { leaveTowards, takeDirection } from "@/lib/game/direction";
import { isPhone } from "@/lib/game/environment";
import { closeFolder, takeLifted } from "@/lib/game/folder-place";
import { drag } from "@/lib/game/gesture";
import { motion } from "@/lib/game/motion";
import { play } from "@/lib/game/sound";
import type { FolderTone } from "@/content/projects/registry";

type Side = { href: string; label: string; icon: ReactNode };

type OpenFolderProps = {
  slug: string;
  tone: FolderTone;
  binderHref: string;
  /** Absents quand le dossier est seul. */
  previous?: Side;
  next?: Side;
  commands: Command[];
  /** Onglets des autres dossiers et boutons, puis la feuille. */
  tabs: ReactNode;
  children: ReactNode;
};

/**
 * Un dossier ouvert : la feuille prend l'écran, les onglets des autres dossiers dépassent.
 * Flèches ou glissement de côté pour changer de dossier, Échap ou glissement vers le bas
 * pour refermer.
 */
const TILTS = [-2.4, 1.6, -1];

export function OpenFolder({
  slug,
  tone,
  binderHref,
  previous,
  next,
  commands,
  tabs,
  children,
}: OpenFolderProps) {
  const router = useRouter();
  const shell = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const close = useRef<() => void>(undefined);
  const previousHref = previous?.href;
  const nextHref = next?.href;

  useEffect(() => {
    document.body.dataset.view = "folder";
    setCommands(commands);
    sheet.current?.focus({ preventScroll: true });
    const gsap = motion();
    const direction = takeDirection();
    const from = takeLifted();
    // Comme une boîte de dialogue : l'en-tête, dessous, ne se touche plus.
    const header = document.querySelector<HTMLElement>("header.menu");
    if (header) header.inert = true;
    if (gsap && direction) {
      gsap.fromTo(
        sheet.current,
        { x: direction * 90, opacity: 0.1 },
        { x: 0, opacity: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" },
      );
    } else if (gsap) {
      const pictures = sheet.current?.querySelectorAll("figure") ?? [];
      const top = shell.current?.getBoundingClientRect().top ?? 0;
      const lowest = window.innerHeight * 0.8;
      gsap
        .timeline()
        .fromTo(
          shell.current,
          {
            y: from === null ? lowest : Math.min(lowest, from - top),
            rotationX: -24,
            scale: 0.97,
            transformOrigin: "50% 0",
            transformPerspective: 1500,
          },
          {
            y: 0,
            rotationX: 0,
            scale: 1,
            duration: 0.46,
            ease: "power3.out",
            clearProps: "transform",
          },
        )
        .fromTo(
          flap.current,
          { rotationX: 0, opacity: 1, transformOrigin: "50% 100%", transformPerspective: 1500 },
          { rotationX: -112, opacity: 0, duration: 0.5, ease: "power2.inOut" },
          0.14,
        )
        .fromTo(
          pictures,
          { y: 90, opacity: 0, rotation: 0 },
          {
            y: 0,
            opacity: 1,
            rotation: (index: number) => TILTS[index] ?? 0,
            duration: 0.42,
            stagger: 0.06,
            ease: "back.out(1.6)",
            clearProps: "transform,opacity",
          },
          0.3,
        )
        .fromTo(
          sheet.current?.querySelector(".fe-c .ch") ?? [],
          { x: 120, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.34,
            ease: "power4.out",
            clearProps: "transform,opacity",
          },
          0.46,
        );
    }
    return () => {
      setCommands(null);
      if (header) header.inert = false;
      if (document.body.dataset.view === "folder") delete document.body.dataset.view;
    };
    // Une seule ouverture par dossier.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const turn = (direction: number) => {
      const href = direction > 0 ? nextHref : previousHref;
      if (!href) return;
      leaveTowards(direction);
      play("page");
      router.push(href);
    };
    let closing = false;
    close.current = () => {
      if (closing) return;
      closing = true;
      play("ferme");
      const leave = () => {
        closeFolder(slug);
        router.push(binderHref);
      };
      const gsap = motion();
      if (!gsap || !shell.current) return leave();
      gsap.to(shell.current, {
        y: window.innerHeight * 0.7,
        rotationX: -18,
        opacity: 0,
        transformOrigin: "50% 0",
        transformPerspective: 1500,
        duration: 0.24,
        ease: "power2.in",
        overwrite: true,
        onComplete: leave,
      });
    };
    // Avant l'écoute générale (components/game/controls.tsx) : ici, les flèches tournent la page.
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn(event.key === "ArrowRight" ? 1 : -1);
      } else if (event.key === "Escape") {
        event.preventDefault();
        close.current?.();
      }
    };
    window.addEventListener("keydown", onKey, true);

    const box = shell.current;
    const page = sheet.current;
    const undo: Array<() => void> = [];
    if (box && page) {
      undo.push(
        drag(box, {
          axis: "y",
          mouse: false,
          span: () => window.innerHeight * 0.8,
          accepts: (_target, direction) =>
            isPhone() && direction > 0 && (sheet.current?.scrollTop ?? 0) < 3,
          onMove: (distance) => {
            box.style.transform = `translateY(${Math.max(0, distance)}px)`;
          },
          onEnd: (outcome) => {
            if (outcome < 0) close.current?.();
            else if (motion()) {
              motion()?.to(box, {
                y: 0,
                duration: 0.28,
                ease: "back.out(1.4)",
                clearProps: "transform",
              });
            } else box.style.removeProperty("transform");
          },
        }),
        drag(box, {
          mouse: false,
          accepts: () => isPhone() && Boolean(previousHref),
          onArm: (armed) => {
            before.current?.classList.toggle("or", armed);
            after.current?.classList.toggle("or", armed);
          },
          onMove: (distance) => {
            page.style.transform = `translateX(${distance * 0.85}px)`;
            for (const [tag, direction] of [
              [before.current, -1],
              [after.current, 1],
            ] as const) {
              if (!tag) continue;
              const shown = -Math.sign(distance) === direction;
              tag.classList.toggle("vu", shown);
              const hidden = (1 - Math.min(1, Math.abs(distance) / 96)) * 100 * direction;
              tag.style.transform = `translateX(${hidden.toFixed(1)}%)`;
            }
          },
          onEnd: (outcome, distance) => {
            before.current?.classList.remove("vu");
            after.current?.classList.remove("vu");
            const gsap = motion();
            if (outcome || !gsap) {
              page.style.transform = "";
              if (outcome) turn(outcome);
              return;
            }
            gsap.fromTo(
              page,
              { x: distance * 0.85 },
              { x: 0, duration: 0.3, ease: "back.out(1.5)", clearProps: "transform" },
            );
          },
        }),
      );
    }
    return () => {
      window.removeEventListener("keydown", onKey, true);
      undo.forEach((stop) => stop());
    };
  }, [router, slug, previousHref, nextHref, binderHref]);

  return (
    <div className={`t-${tone}`}>
      <div className="voile-d" aria-hidden onClick={() => close.current?.()} />
      {/* La croix et le fond referment en rangeant le dossier, avant de changer d'adresse. */}
      <div
        className={`dossier t-${tone}`}
        onClickCapture={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          const target = event.target as Element;
          if (!target.closest(".d-x") && target !== event.currentTarget) return;
          event.preventDefault();
          event.stopPropagation();
          close.current?.();
        }}
      >
        <div className="coque" ref={shell}>
          {tabs}
          <div className="d-cadre">
            <div className="feuille" ref={sheet} tabIndex={-1}>
              {children}
            </div>
            <div className="rabat" ref={flap} aria-hidden />
          </div>
        </div>
      </div>
      {previous ? (
        <div ref={before} className="voisin ga" aria-hidden>
          {previous.icon}
          <b>{previous.label}</b>
        </div>
      ) : null}
      {next ? (
        <div ref={after} className="voisin dr" aria-hidden>
          {next.icon}
          <b>{next.label}</b>
        </div>
      ) : null}
    </div>
  );
}
