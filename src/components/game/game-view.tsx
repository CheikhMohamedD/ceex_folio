"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { leaveTowards, takeDirection } from "@/lib/game/direction";
import { isPhone } from "@/lib/game/environment";
import { isReturning } from "@/lib/game/folder-place";
import { drag, elastic } from "@/lib/game/gesture";
import { motion } from "@/lib/game/motion";

export type Neighbour = { href: string; label: string; icon: ReactNode };

type GameViewProps = {
  /** Nom de l'écran, posé sur <body> pour la feuille de style. */
  name: "crafts" | "craft" | "projects" | "contact" | "services" | "blog" | "colophon";
  className: string;
  labelledBy: string;
  previous?: Neighbour;
  next?: Neighbour;
  children: ReactNode;
};

/**
 * Un écran du jeu. Au doigt, on le fait glisser vers son voisin : l'étiquette du voisin
 * s'annonce au bord et passe à l'or quand le geste est gagné. L'écran suivant entre par le
 * même côté.
 */
export function GameView({ name, className, labelledBy, previous, next, children }: GameViewProps) {
  const router = useRouter();
  const view = useRef<HTMLElement>(null);
  const before = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const previousHref = previous?.href;
  const nextHref = next?.href;

  useEffect(() => {
    document.body.dataset.view = name;
    const element = view.current;
    const gsap = motion();
    const direction = takeDirection();
    // Un dossier refermé découvre le classeur, déjà là dessous.
    if (element && gsap && !((name === "projects" || name === "blog") && isReturning())) {
      if (direction) {
        gsap.fromTo(
          element,
          { x: direction * window.innerWidth * 0.55, opacity: 0.2 },
          {
            x: 0,
            opacity: 1,
            duration: 0.3,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      } else {
        gsap.fromTo(
          element,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: "none", clearProps: "opacity" },
        );
      }
    }
    return () => {
      if (document.body.dataset.view === name) delete document.body.dataset.view;
    };
  }, [name]);

  useEffect(() => {
    const element = view.current;
    if (!element) return;
    const target = (direction: number) => (direction > 0 ? nextHref : previousHref);
    const label = (direction: number) => (direction > 0 ? after.current : before.current);
    const resist = (distance: number) =>
      target(-Math.sign(distance)) ? distance * 0.84 : elastic(distance, 46);
    const announce = (distance: number) => {
      for (const direction of [-1, 1]) {
        const tag = label(direction);
        if (!tag) continue;
        const shown = distance !== 0 && -Math.sign(distance) === direction;
        tag.classList.toggle("vu", shown);
        const hidden = (1 - Math.min(1, Math.abs(distance) / 96)) * 100 * direction;
        tag.style.transform = `translateX(${shown ? hidden.toFixed(1) : direction * 100}%)`;
      }
    };

    return drag(element, {
      mouse: false,
      accepts: () => isPhone(),
      onStart: () => motion()?.killTweensOf(element),
      onArm: (armed) => {
        before.current?.classList.toggle("or", armed);
        after.current?.classList.toggle("or", armed);
      },
      onMove: (distance) => {
        element.style.transform = `translateX(${resist(distance).toFixed(1)}px)`;
        announce(target(-Math.sign(distance)) ? distance : 0);
      },
      onEnd: (outcome, distance) => {
        announce(0);
        const href = outcome ? target(outcome) : undefined;
        const gsap = motion();
        const x = resist(distance);
        if (href) {
          leaveTowards(outcome);
          if (gsap) {
            gsap.fromTo(
              element,
              { x },
              { x: -outcome * window.innerWidth, duration: 0.14, ease: "power1.in" },
            );
          }
          router.push(href);
          return;
        }
        if (gsap) {
          gsap.fromTo(
            element,
            { x },
            { x: 0, duration: 0.32, ease: "back.out(1.5)", clearProps: "transform" },
          );
        } else element.style.transform = "";
      },
    });
  }, [router, previousHref, nextHref]);

  // L'écran quitté reste en mémoire (Activity) : il retrouve sa place avant d'être caché.
  useEffect(() => {
    const element = view.current;
    return () => {
      motion()?.killTweensOf(element);
      if (element) {
        element.style.transform = "";
        element.style.opacity = "";
      }
    };
  }, []);

  return (
    <>
      <section ref={view} className={`vue ${className}`} aria-labelledby={labelledBy}>
        {children}
      </section>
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
    </>
  );
}
