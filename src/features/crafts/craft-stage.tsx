"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/game/icon";
import { craftScene } from "@/components/game/images";
import { Picture } from "@/components/game/picture";
import { useDrawing } from "@/components/game/sea";
import { Striker } from "@/components/game/striker";
import type { Outfit } from "@/content/craft-slugs";
import { wave } from "@/lib/game/circuits";
import { motion } from "@/lib/game/motion";
import { sky } from "@/lib/game/sky";
import { read, write } from "@/lib/game/storage";
import { CRAFT_SLUGS } from "@/content/craft-slugs";
import { ALL_SEEN_EVENT, SEEN_KEY } from "./seen";

type CraftStageProps = {
  /** Le métier à compter comme vu ; absent sur une fiche de service. */
  slug?: string;
  outfit: Outfit;
  pose: number;
  /** Rang du métier : chaque scène a sa propre vague. */
  index: number;
  copy: { move: string; hit: string; tap: string; combo: string; hits: string[] };
};

/** Le visiteur sait déjà qu'on peut frapper : l'indice ne revient pas d'une fiche à l'autre. */
let learned = false;

/** « 3 coups », le nombre en grand. */
function tally(text: string): ReactNode {
  const [, count, rest] = /^(\d+)(.*)$/.exec(text) ?? [];
  return count ? (
    <>
      <b>{count}</b>
      {rest}
    </>
  ) : (
    text
  );
}

/** La scène d'un métier : son décor, et Cheikh en tenue qu'on fait frapper. */
export function CraftStage({ slug, outfit, pose, index, copy }: CraftStageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const shock = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [tapped, setTapped] = useState(learned);
  const [label, setLabel] = useState(copy.move);

  const draw = useCallback(() => {
    const box = stage.current;
    if (!box?.clientWidth || !ground.current) return;
    wave(ground.current, box.clientWidth, Math.round(box.clientHeight * 0.3), {
      ...sky().sea,
      seed: 7 + index * 5,
      y: 24,
      amp: 13,
      step: 210,
      traces: 4,
      gap: 13,
    });
  }, [index]);
  useDrawing(draw);

  useEffect(() => {
    const seen = read<string[]>(SEEN_KEY, []);
    let invitation = 0;
    if (slug && !seen.includes(slug)) {
      write(SEEN_KEY, [...seen, slug]);
      if (seen.length + 1 === CRAFT_SLUGS.length) {
        invitation = window.setTimeout(() => window.dispatchEvent(new Event(ALL_SEEN_EVENT)), 900);
      }
    }
    const gsap = motion();
    gsap?.fromTo(
      scene.current?.querySelector("img") ?? [],
      { scale: 1.12 },
      { scale: 1, duration: 0.7, ease: "power3.out", clearProps: "transform" },
    );
    gsap?.fromTo(
      hero.current?.querySelector(".ch") ?? [],
      { x: -140, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.34, ease: "power4.out", clearProps: "transform,opacity" },
    );
    return () => window.clearTimeout(invitation);
  }, [slug]);

  return (
    <div className="stage" ref={stage}>
      <div className="im" ref={scene}>
        <Picture src={craftScene(outfit)} alt="" size={1000} eager />
      </div>
      <canvas ref={ground} className="f-sol" aria-hidden />
      <div className="perso" ref={hero}>
        <i className="om" />
        <i className="choc" ref={shock} />
        <Striker
          outfit={outfit}
          rest={pose}
          label={copy.hit}
          shock={shock}
          onHit={(hits, finished) => {
            motion()?.fromTo(
              scene.current,
              { x: -5, y: 3 },
              {
                x: 0,
                y: 0,
                duration: 0.26,
                ease: "elastic.out(1.2,.3)",
                overwrite: true,
                clearProps: "transform",
              },
            );
            learned = true;
            setTapped(true);
            setLabel(finished ? copy.combo : (copy.hits[hits - 1] ?? ""));
          }}
          onRest={() => {
            setLabel(copy.move);
          }}
        />
      </div>
      <span className="tech">{tally(label)}</span>
      {tapped ? null : (
        <span className="indice">
          <Icon name="hand-finger" />
          {copy.tap}
        </span>
      )}
    </div>
  );
}
