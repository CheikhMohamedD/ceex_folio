"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nearest } from "@/lib/game/focus";
import { loadMotion } from "@/lib/game/motion";
import { leaveTowards } from "@/lib/game/direction";
import { reducedMotion } from "@/lib/game/environment";
import { INTERFACE_SOUNDS, play, preload, startSound } from "@/lib/game/sound";
import { savesData } from "@/lib/game/warm";

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const visible = (element: HTMLElement) => element.getClientRects().length > 0;

/** Les flèches vont à l'élément le plus proche dans la direction choisie. */
function step(dx: number, dy: number, scope: ParentNode): boolean {
  const items = [...scope.querySelectorAll<HTMLElement>("[data-n], .btn, .sk")].filter(visible);
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !items.includes(active)) {
    items[0]?.focus();
    return items.length > 0;
  }
  // Un élément peut nommer son voisin de gauche ou de droite, quand la géométrie ne suffit pas.
  const named = dx > 0 ? active.dataset.right : dx < 0 ? active.dataset.left : undefined;
  const beside = items.find((item) => named && item.id === named);
  if (beside) {
    beside.focus();
    play("choix", { volume: 0.6 });
    return true;
  }
  const others = items.filter((item) => item !== active);
  const index = nearest(
    active.getBoundingClientRect(),
    others.map((item) => item.getBoundingClientRect()),
    dx,
    dy,
  );
  const target = others[index];
  if (!target) return false;
  target.focus();
  play("choix", { volume: 0.6 });
  return true;
}

/** Le lien « métier précédent » ou « suivant » de l'écran affiché. */
function neighbour(direction: number): HTMLElement | undefined {
  if (!direction) return undefined;
  return [...document.querySelectorAll<HTMLElement>(`[data-turn="${direction}"]`)].find(visible);
}

type ControlsProps = {
  /** Les trois écrans, dans l'ordre des touches 1, 2 et 3. */
  screens: string[];
};

/**
 * Le clavier et le son, pour toutes les pages : flèches dans un écran du jeu, 1 à 3 pour
 * changer d'écran, J et S pour le ciel et le son, Échap pour revenir à la roue. Chaque
 * famille de bouton a son bruit ; data-sound le change ou le coupe.
 */
export function Controls({ screens }: ControlsProps) {
  const router = useRouter();

  useEffect(() => {
    startSound();
    const idle = window.setTimeout(() => {
      if (!reducedMotion()) void loadMotion();
      if (!savesData()) void preload([...INTERFACE_SOUNDS, "jour", "nuit"]);
    }, 300);
    return () => window.clearTimeout(idle);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.matches("input, textarea, select, [contenteditable]")) return;
      const dialog = document.querySelector<HTMLElement>("dialog[open]");
      const arrow = ARROWS[event.key];
      if (arrow) {
        // Dans un panneau qui défile seul, haut et bas font défiler.
        if (arrow[1] && target.matches("[data-scroll]")) return;
        // Sur une fiche de métier, gauche et droite passent au métier voisin.
        const turn = dialog || target.closest(".corps") ? null : neighbour(arrow[0]);
        if (turn) {
          event.preventDefault();
          leaveTowards(arrow[0]);
          turn.click();
          return;
        }
        const views = [...document.querySelectorAll<HTMLElement>(".vue")];
        const scope = dialog ?? views.find(visible);
        if (scope && step(...arrow, scope)) event.preventDefault();
        return;
      }
      if (dialog) return;
      const screen = /^[123]$/.test(event.key) ? screens[Number(event.key) - 1] : undefined;
      if (screen) {
        play("page");
        router.push(screen);
      } else if (event.key === "Escape" && document.body.dataset.view !== "crafts" && screens[0]) {
        play("retour");
        // Une fiche de service remonte aux services ; tout le reste, à la roue.
        const parent = [...document.querySelectorAll<HTMLAnchorElement>("[data-parent]")];
        router.push(parent.find(visible)?.getAttribute("href") ?? screens[0]);
      } else {
        document
          .querySelector<HTMLElement>(`.hud [data-key="${CSS.escape(event.key.toLowerCase())}"]`)
          ?.click();
      }
    };

    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>("a, button");
      if (!button || button.closest("[data-sound=off]")) return;
      play(button.dataset.sound ?? (button.matches(".btn.or, .btn-primary") ? "valide" : "choix"));
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick, true);
    };
  }, [router, screens]);

  return null;
}
