"use client";

import { clsx } from "clsx";
import { Hand } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { craftThumb } from "@/components/game/images";
import { Picture } from "@/components/game/picture";
import { useDrawing } from "@/components/game/sea";
import { sprite } from "@/components/game/sprite";
import type { Outfit } from "@/content/craft-slugs";
import { canvas, dot, stroke, type Point } from "@/lib/game/circuits";
import { isPhone } from "@/lib/game/environment";
import { drag, vibrate } from "@/lib/game/gesture";
import { loadMotion, motion } from "@/lib/game/motion";
import { distanceFrom, nearestNotch, notchOf } from "@/lib/game/dial";
import { sky } from "@/lib/game/sky";
import { play } from "@/lib/game/sound";
import { read, write } from "@/lib/game/storage";
import { tornOctagon } from "@/lib/game/torn-paper";
import { SEEN_KEY } from "./seen";

export type WheelCraft = {
  slug: string;
  href: string;
  outfit: Outfit;
  pose: number;
  name: string;
  text: string;
};

export type WheelCopy = {
  lead: string;
  start: string;
  projects: string;
  wheel: string;
  portrait: string;
  seeCraft: string;
  turn: string;
  allSeen: string;
  talk: string;
};

type WheelProps = {
  crafts: WheelCraft[];
  copy: WheelCopy;
  links: { contact: string; projects: string };
  children: React.ReactNode;
};

const TURNED_KEY = "roue";

/**
 * La roue des métiers. À la souris elle est posée : on survole un métier, Cheikh passe sa
 * tenue. Au doigt c'est un cadran : on la fait tourner, le métier du bas est choisi.
 */
export function Wheel({ crafts, copy, links, children }: WheelProps) {
  const router = useRouter();
  const count = crafts.length;
  const wheel = useRef<HTMLDivElement>(null);
  const wires = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLButtonElement>(null);
  /** Position du cadran (en crans) : lue et écrite à chaque image, hors de React. */
  const dial = useRef(0);
  const [active, setActive] = useState<number | null>(null);
  const [phone, setPhone] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const [notice, setNotice] = useState(false);
  const activeRef = useRef<number | null>(null);

  const angle = useCallback(
    (index: number) =>
      isPhone()
        ? Math.PI / 2 - ((index - dial.current) * 2 * Math.PI) / count
        : -Math.PI / 2 + (index * 2 * Math.PI) / count,
    [count],
  );

  /** Un câble par métier, du centre vers l'image ; celui qu'on vise s'allume. */
  const draw = useCallback(() => {
    const box = wheel.current;
    if (!box || !wires.current || !box.clientWidth) return;
    const size = box.clientWidth;
    const c = canvas(wires.current, size, box.clientHeight);
    const center = size / 2;
    const gap = isPhone() ? 6 : 9;
    const { wire, wireOn, ground, sea } = sky();
    crafts.forEach((_, index) => {
      const a = angle(index);
      const on = activeRef.current === index;
      for (let k = -1; k <= 1; k++) {
        const at = (t: number): Point => [
          center + Math.cos(a) * size * t - Math.sin(a) * k * gap,
          center + Math.sin(a) * size * t + Math.cos(a) * k * gap,
        ];
        stroke(c, [at(0.17), at(0.245 + k * 0.012), at(0.29)], on ? wireOn : wire, on ? 3.4 : 2);
        if (k) dot(c, at(0.247 + k * 0.012), 3.4, ground, on ? "#eab04c" : sea.border, 1.8);
      }
    });
  }, [angle, crafts]);
  useDrawing(draw);

  const aim = useCallback(
    (index: number | null) => {
      if (activeRef.current === index) return;
      activeRef.current = index;
      setActive(index);
      draw();
      motion()?.fromTo(
        hero.current,
        { scale: 0.84, opacity: 0.2 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.24,
          ease: "back.out(2)",
          overwrite: true,
          clearProps: "transform,opacity",
        },
      );
    },
    [draw],
  );

  // À la souris ou au clavier, quitter la roue remet Cheikh en explorateur.
  useEffect(() => {
    const box = wheel.current;
    if (!box || phone) return;
    const leave = (event: PointerEvent | FocusEvent) => {
      const next = event.type === "focusout" ? event.relatedTarget : document.activeElement;
      if (!(next instanceof Node && box.contains(next))) aim(null);
    };
    box.addEventListener("pointerleave", leave);
    box.addEventListener("focusout", leave);
    return () => {
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("focusout", leave);
    };
  }, [aim, phone]);

  /** Pose le cadran : la feuille de style place les métiers, le plus proche grossit. */
  const place = useCallback(() => {
    const box = wheel.current;
    if (!box || !isPhone()) return;
    box.classList.add("tourne-la");
    box.style.setProperty("--p", String(dial.current));
    box.querySelectorAll<HTMLElement>(".mt").forEach((item, index) => {
      const near = Math.max(0, 1 - Math.abs(distanceFrom(index, dial.current, count)));
      item.style.setProperty("--z", (0.86 + near * 0.42).toFixed(3));
      item.style.zIndex = String(2 + Math.round(near * 5));
    });
    const notch = notchOf(dial.current, count);
    if (notch !== activeRef.current) {
      vibrate(6);
      play("cran");
      aim(notch);
    } else draw();
  }, [aim, count, draw]);

  const turnTo = useCallback(
    (index: number, duration = 0.46) => {
      const target = dial.current + distanceFrom(index, dial.current, count);
      const state = { value: dial.current };
      const settle = () => {
        dial.current = notchOf(target, count);
        place();
      };
      const gsap = motion();
      if (!gsap) return settle();
      gsap.killTweensOf(dial);
      gsap.to(state, {
        value: target,
        duration,
        ease: "back.out(1.25)",
        onUpdate: () => {
          dial.current = state.value;
          place();
        },
        onComplete: settle,
      });
    },
    [count, place],
  );

  // Téléphone ou ordinateur : le cadran choisit toujours un métier, la roue posée aucun.
  useLayoutEffect(() => {
    const adapt = () => {
      const small = isPhone();
      setPhone(small);
      setSeen(read<string[]>(SEEN_KEY, []));
      setHint(small && !read(TURNED_KEY, false));
      if (small) {
        activeRef.current = notchOf(dial.current, count);
        setActive(activeRef.current);
      } else {
        activeRef.current = null;
        setActive(null);
        wheel.current?.classList.remove("tourne-la");
        wheel.current?.querySelectorAll<HTMLElement>(".mt").forEach((item) => {
          item.style.removeProperty("--z");
          item.style.zIndex = "";
        });
      }
    };
    adapt();
    const query = window.matchMedia("(max-width: 900px)");
    query.addEventListener("change", adapt);
    return () => query.removeEventListener("change", adapt);
  }, [count]);

  useEffect(() => {
    const shown = seen.length === count && !read("vus-dit", false);
    if (!shown) return;
    const timer = window.setTimeout(() => {
      setNotice(true);
      write("vus-dit", true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [seen, count]);

  useEffect(() => {
    const box = wheel.current;
    if (!box) return;
    void loadMotion();
    const pitch = () => box.clientWidth * 0.3;
    let from = 0;
    return drag(box, {
      mouse: false,
      span: pitch,
      accepts: () => isPhone(),
      onStart: () => {
        from = dial.current;
        setHint(false);
        write(TURNED_KEY, true);
      },
      onMove: (distance) => {
        dial.current = from - distance / pitch();
        place();
      },
      onEnd: (outcome, _distance, speed) =>
        turnTo(nearestNotch(dial.current, from, outcome, speed), 0.5),
    });
  }, [place, turnTo]);

  function open(event: MouseEvent, index: number) {
    // Sur le cadran, un métier de côté vient d'abord au centre ; un second appui l'ouvre.
    if (!isPhone() || Math.abs(distanceFrom(index, dial.current, count)) <= 0.3) return;
    event.preventDefault();
    turnTo(index);
  }

  const craft = active === null ? undefined : crafts[active];
  const first = crafts[0];

  const sheet = (item: WheelCraft) => (
    <>
      <h2>{item.name}</h2>
      <p>{item.text}</p>
      <div className="actes lu-a">
        <Link className="btn or" href={item.href}>
          {copy.seeCraft}
        </Link>
        <Link className="btn" href={links.contact}>
          {copy.start}
        </Link>
      </div>
    </>
  );

  return (
    <>
      <div className="intro">
        {children}
        <div className="lu" aria-live="polite">
          {craft ? (
            sheet(craft)
          ) : (
            <>
              <p className="lu-0">{copy.lead}</p>
              {first ? <div className="lu-1">{sheet(first)}</div> : null}
            </>
          )}
        </div>
        <div className="actes">
          <Link className="btn or" href={links.contact}>
            {copy.start}
          </Link>
          <Link className="btn" href={links.projects}>
            {copy.projects}
          </Link>
        </div>
      </div>
      {/* Le survol n'est qu'un aperçu : chaque métier est un lien, au clavier aussi. */}
      <nav ref={wheel} className={clsx("roue", craft && "vif")} aria-label={copy.wheel}>
        <canvas ref={wires} className="fils" aria-hidden />
        <span className="soleil" aria-hidden />
        <span className="centre papier" style={{ "--m": tornOctagon(5) } as CSSProperties}>
          <Picture src="/jeu/heros.webp" alt={copy.portrait} size={900} eager />
        </span>
        <button
          ref={hero}
          type="button"
          tabIndex={-1}
          aria-hidden
          className="ch tn pose"
          style={craft ? sprite(craft.outfit, craft.pose) : undefined}
          onClick={() => {
            if (phone && craft) router.push(craft.href);
          }}
        />
        {crafts.map((item, index) => (
          <Link
            key={item.slug}
            href={item.href}
            data-n
            className={clsx("mt", active === index && "on", seen.includes(item.slug) && "vu")}
            style={{ "--i": index } as CSSProperties}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch" && !phone) aim(index);
            }}
            onFocus={(event) => {
              if (!phone) aim(index);
              else if (event.currentTarget.matches(":focus-visible")) turnTo(index);
            }}
            onClick={(event) => open(event, index)}
          >
            <span className="papier" style={{ "--m": tornOctagon(index + 11) } as CSSProperties}>
              <Picture src={craftThumb(item.outfit)} alt="" size={400} eager />
            </span>
            <b>{item.name}</b>
          </Link>
        ))}
      </nav>
      {hint ? (
        <span className="indice tourne">
          <Hand aria-hidden />
          {copy.turn}
        </span>
      ) : null}
      {notice ? (
        <div className="mot" role="status">
          <span>{copy.allSeen}</span>
          <Link className="btn or" href={links.contact}>
            {copy.talk}
          </Link>
        </div>
      ) : null}
    </>
  );
}
