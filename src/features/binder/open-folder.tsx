"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { setCommands, type Command } from "@/lib/game/commands";
import { leaveTowards, takeDirection } from "@/lib/game/direction";
import { isPhone } from "@/lib/game/environment";
import { drag } from "@/lib/game/gesture";
import { motion } from "@/lib/game/motion";
import { play } from "@/lib/game/sound";
import type { FolderTone } from "@/content/projects/registry";

type Side = { href: string; label: string; icon: ReactNode };

type OpenFolderProps = {
  tone: FolderTone;
  binderHref: string;
  previous: Side;
  next: Side;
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
export function OpenFolder({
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
  const previousHref = previous.href;
  const nextHref = next.href;

  useEffect(() => {
    document.body.dataset.view = "folder";
    setCommands(commands);
    sheet.current?.focus({ preventScroll: true });
    const gsap = motion();
    const direction = takeDirection();
    if (gsap && direction) {
      gsap.fromTo(
        sheet.current,
        { x: direction * 90, opacity: 0.1 },
        { x: 0, opacity: 1, duration: 0.28, ease: "power3.out", clearProps: "transform,opacity" },
      );
    } else if (gsap) {
      const pictures = sheet.current?.querySelectorAll("figure") ?? [];
      gsap
        .timeline()
        .fromTo(
          shell.current,
          {
            y: window.innerHeight * 0.4,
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
          { y: 90, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.06,
            ease: "back.out(1.6)",
            clearProps: "transform,opacity",
          },
          0.3,
        );
    }
    return () => {
      setCommands(null);
      if (document.body.dataset.view === "folder") delete document.body.dataset.view;
    };
    // Une seule ouverture par dossier.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const turn = (direction: number) => {
      leaveTowards(direction);
      play("page");
      router.push(direction > 0 ? nextHref : previousHref);
    };
    const close = () => {
      play("ferme");
      router.push(binderHref);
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
        close();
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
          accepts: (_target, direction) => isPhone() && direction > 0 && window.scrollY < 3,
          onMove: (distance) => {
            box.style.transform = `translateY(${Math.max(0, distance)}px)`;
          },
          onEnd: (outcome) => {
            if (outcome < 0) close();
            else if (motion()) {
              motion()?.to(box, { y: 0, duration: 0.28, clearProps: "transform" });
            } else box.style.removeProperty("transform");
          },
        }),
        drag(box, {
          mouse: false,
          accepts: () => isPhone(),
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
          onEnd: (outcome) => {
            before.current?.classList.remove("vu");
            after.current?.classList.remove("vu");
            page.style.transform = "";
            if (outcome) turn(outcome);
          },
        }),
      );
    }
    return () => {
      window.removeEventListener("keydown", onKey, true);
      undo.forEach((stop) => stop());
    };
  }, [router, previousHref, nextHref, binderHref]);

  return (
    <div className={`dossier t-${tone}`}>
      <div className="coque" ref={shell}>
        {tabs}
        <div className="d-cadre">
          <div className="feuille" ref={sheet} tabIndex={-1}>
            {children}
          </div>
          <div className="rabat" ref={flap} aria-hidden />
        </div>
      </div>
      <div ref={before} className="voisin ga" aria-hidden>
        {previous.icon}
        <b>{previous.label}</b>
      </div>
      <div ref={after} className="voisin dr" aria-hidden>
        {next.icon}
        <b>{next.label}</b>
      </div>
    </div>
  );
}
