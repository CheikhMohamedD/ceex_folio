"use client";

import { Pointer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { craftScene } from "@/components/game/images";
import { Picture } from "@/components/game/picture";
import { useDrawing } from "@/components/game/sea";
import { Striker } from "@/components/game/striker";
import type { Outfit } from "@/content/craft-slugs";
import { wave } from "@/lib/game/circuits";
import { motion } from "@/lib/game/motion";
import { sky } from "@/lib/game/sky";
import { read, write } from "@/lib/game/storage";
import { SEEN_KEY } from "./seen";

type CraftStageProps = {
  slug: string;
  outfit: Outfit;
  pose: number;
  /** Rang du métier : chaque scène a sa propre vague. */
  index: number;
  copy: { move: string; hit: string; tap: string; combo: string; hits: string[] };
};

/** La scène d'un métier : son décor, et Cheikh en tenue qu'on fait frapper. */
export function CraftStage({ slug, outfit, pose, index, copy }: CraftStageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const shock = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const [tapped, setTapped] = useState(false);
  const [label, setLabel] = useState(copy.move);
  const [count, setCount] = useState(0);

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
    if (!seen.includes(slug)) write(SEEN_KEY, [...seen, slug]);
    const gsap = motion();
    gsap?.fromTo(
      hero.current,
      { x: -140, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.34, ease: "power4.out", clearProps: "transform,opacity" },
    );
  }, [slug]);

  return (
    <div className="stage" ref={stage}>
      <div className="im">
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
            setTapped(true);
            setCount(finished ? 0 : hits);
            setLabel(finished ? copy.combo : (copy.hits[hits - 1] ?? ""));
          }}
          onRest={() => {
            setCount(0);
            setLabel(copy.move);
          }}
        />
      </div>
      <span className="tech" data-count={count || undefined}>
        {label}
      </span>
      {tapped ? null : (
        <span className="indice">
          <Pointer aria-hidden />
          {copy.tap}
        </span>
      )}
    </div>
  );
}
