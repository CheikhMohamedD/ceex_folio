"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isPhone, reducedMotion } from "@/lib/game/environment";
import { nearest } from "@/lib/game/focus";
import { drag, elastic } from "@/lib/game/gesture";
import { INTERFACE_SOUNDS, play, preload, startSound } from "@/lib/game/sound";
import { savesData } from "@/lib/game/warm";
import { notifyCommands, onCommands } from "./commands";
import { currentPost, POSTS } from "./nav";

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const TARGETS =
  "a[href], button:not(:disabled), input:not([type=hidden]), select, textarea, summary, [tabindex='0']";

const visible = (element: Element) =>
  element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
const openDialog = () => document.querySelector<HTMLDialogElement>("dialog[open]");
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches("input:not([type=radio]):not([type=checkbox]), textarea, select");
const lit = () => document.documentElement.classList.contains("clavier");

/** Les flèches vont à l'élément le plus proche, là où l'œil l'attend. */
function step(dx: number, dy: number): void {
  const scope: ParentNode = openDialog() ?? document;
  const items = [...scope.querySelectorAll<HTMLElement>(TARGETS)].filter(visible);
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !items.includes(active)) {
    const first =
      items.find((item) => item.matches('.jq[aria-current="true"]')) ??
      items.find((item) => item.closest("main")) ??
      items[0];
    first?.focus();
    return;
  }
  const others = items.filter((item) => item !== active);
  const index = nearest(
    active.getBoundingClientRect(),
    others.map((item) => item.getBoundingClientRect()),
    dx,
    dy,
  );
  const target = others[index];
  if (!target) return;
  target.focus();
  target.scrollIntoView({ block: "nearest", inline: "nearest" });
  play("choix", { volume: 0.6 });
}

type Hint = { keys: string[]; label: string };
type KeysCopy = Record<"move" | "open" | "pages" | "fields" | "save" | "close", string>;

/** Ce que les touches font, là où se trouve le viseur. */
function readHints(copy: KeysCopy): Hint[] {
  if (openDialog()) {
    return [
      { keys: ["Tab"], label: copy.fields },
      { keys: ["Ctrl", "Entrée"], label: copy.save },
      { keys: ["Échap"], label: copy.close },
    ];
  }
  const own = [...document.querySelectorAll<HTMLElement>("main [data-key][data-hint]")]
    .filter(visible)
    .map((element) => ({
      keys: [(element.dataset.key ?? "").toUpperCase()],
      label: element.dataset.hint ?? "",
    }));
  return [
    { keys: ["↑", "↓", "←", "→"], label: copy.move },
    { keys: ["Entrée"], label: copy.open },
    ...own,
    { keys: ["1", "2", "3", "4", "5"], label: copy.pages },
  ];
}

const nameOf = (element: Element | null) =>
  element instanceof HTMLElement && element.matches(TARGETS)
    ? (
        element.querySelector(".n")?.textContent ??
        element.getAttribute("aria-label") ??
        element.textContent ??
        ""
      ).trim()
    : "";

/**
 * Le clavier, le doigt et le son des Coulisses, avec les gestes de La Boussole : flèches et
 * viseur d'or, 1 à 5 pour changer de poste, une lettre par action de la fiche, et la barre du
 * bas qui dit ce que les touches font. Au doigt, glisser mène au poste voisin.
 */
export function Keys({ copy, help, owner }: { copy: KeysCopy; help: ReactNode; owner: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reticle = useRef<HTMLDivElement>(null);
  const [hints, setHints] = useState<Hint[]>([]);
  const [where, setWhere] = useState("");

  useEffect(() => {
    startSound();
    const idle = window.setTimeout(() => {
      if (!savesData()) void preload([...INTERFACE_SOUNDS, "acquis", "erreur"]);
    }, 400);
    return () => window.clearTimeout(idle);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(notifyCommands);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        setHints(readHints(copy));
        setWhere(lit() ? nameOf(document.activeElement) : "");
      });
    };
    const stop = onCommands(read);
    document.addEventListener("focusin", read);
    window.addEventListener("resize", read);
    read();
    return () => {
      stop();
      document.removeEventListener("focusin", read);
      window.removeEventListener("resize", read);
      window.cancelAnimationFrame(frame);
    };
  }, [copy]);

  // Le viseur : quatre équerres d'or autour de l'élément visé, tant que le clavier mène.
  useEffect(() => {
    const element = reticle.current;
    if (!element) return;
    let frame = 0;
    let host: Element | null = null;
    const follow = () => {
      frame = lit() ? window.requestAnimationFrame(follow) : 0;
      const target = document.activeElement;
      const dialog = openDialog();
      // Au-dessus d'un panneau, il faut remonter dans la couche du navigateur.
      if (host !== dialog || !element.matches(":popover-open")) {
        host = dialog;
        if (element.matches(":popover-open")) element.hidePopover();
        element.showPopover();
      }
      const on = lit() && target instanceof HTMLElement && target.matches(TARGETS);
      element.classList.toggle("on", on);
      if (!on) return;
      const box = target.getBoundingClientRect();
      element.style.transform = `translate(${box.left}px, ${box.top}px)`;
      element.style.width = `${box.width}px`;
      element.style.height = `${box.height}px`;
    };
    const light = (event: KeyboardEvent) => {
      if (event.key !== "Tab" && !ARROWS[event.key] && !/^[1-5]$/.test(event.key)) return;
      if (typing(event.target) && event.key !== "Tab") return;
      document.documentElement.classList.add("clavier");
      if (!frame) frame = window.requestAnimationFrame(follow);
    };
    const dim = (event: PointerEvent) => {
      if (event.type === "pointermove" && Math.hypot(event.movementX, event.movementY) < 4) return;
      if (!lit()) return;
      document.documentElement.classList.remove("clavier");
      element.classList.remove("on");
      notifyCommands();
    };
    window.addEventListener("keydown", light, true);
    window.addEventListener("pointerdown", dim);
    window.addEventListener("pointermove", dim);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", light, true);
      window.removeEventListener("pointerdown", dim);
      window.removeEventListener("pointermove", dim);
      document.documentElement.classList.remove("clavier");
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing(event.target)) return;
      const arrow = ARROWS[event.key];
      if (arrow) {
        if ((event.target as HTMLElement).matches("input[type=radio]")) return;
        event.preventDefault();
        step(...arrow);
        return;
      }
      if (openDialog()) return;
      const post = POSTS[Number(event.key) - 1];
      if (post && /^[1-5]$/.test(event.key)) {
        play("page");
        router.push(post.href);
        return;
      }
      const key = event.key.toLowerCase();
      const target = [
        ...document.querySelectorAll<HTMLElement>(`[data-key="${CSS.escape(key)}"]`),
      ].find(visible);
      if (!target) return;
      event.preventDefault();
      if (target.matches("input")) target.focus();
      else target.click();
    };
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>("a, button, summary");
      if (!button || button.closest("[data-sound=off]")) return;
      play(button.dataset.sound ?? (button.matches(".btn.or") ? "valide" : "choix"));
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  // Glisser vers le poste voisin : la page suit le doigt, puis part ou revient.
  useEffect(() => {
    const index = POSTS.findIndex((post) => post.key === currentPost(pathname));
    // La page quittée reste un moment dans le DOM, cachée : on ne garde que celle qui se voit.
    const main = () => [...document.querySelectorAll<HTMLElement>("main")].find(visible) ?? null;
    const settle = (element: HTMLElement | null, from: number, to: number) => {
      if (!element) return;
      element.style.transform = "";
      if (reducedMotion()) return;
      element.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: to ? 140 : 280, easing: to ? "ease-in" : "cubic-bezier(.2,1.2,.4,1)" },
      );
    };
    const resist = (distance: number) =>
      POSTS[index - Math.sign(distance)] ? distance * 0.84 : elastic(distance, 46);
    return drag(document.body, {
      mouse: false,
      accepts: (target) =>
        isPhone() && !openDialog() && !target.closest(".menu-nav, .parch.ouverte"),
      onMove: (distance) => {
        const element = main();
        if (element) element.style.transform = `translateX(${resist(distance)}px)`;
      },
      onEnd: (outcome, distance) => {
        const post = outcome ? POSTS[index + outcome] : undefined;
        settle(main(), resist(distance), post ? -outcome * window.innerWidth : 0);
        if (post) {
          play("page");
          router.push(post.href);
        }
      },
    });
  }, [pathname, router]);

  return (
    <>
      <div className="cmd">
        <div className="cmd-l" aria-hidden="true">
          {where ? (
            <span className="ou">
              <i className="los" />
              <b>{where}</b>
            </span>
          ) : null}
          {hints.map((hint) => (
            <span key={hint.keys.join() + hint.label}>
              {hint.keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
              {hint.label}
            </span>
          ))}
        </div>
        {help}
        <span className="sauve">
          <i className="los" />
          {owner}
        </span>
      </div>
      <div className="cible" ref={reticle} popover="manual" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </>
  );
}
