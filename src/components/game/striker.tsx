"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Outfit } from "@/content/craft-slugs";
import { vibrate } from "@/lib/game/gesture";
import { motion } from "@/lib/game/motion";
import { play } from "@/lib/game/sound";
import { dress, POSE, sprite } from "./sprite";

/** La série : chaque appui est un coup, le dernier est la pose de victoire. */
const COMBO = [
  POSE.jab,
  POSE.signature,
  POSE.rush,
  POSE.jab,
  POSE.signature,
  POSE.charge,
  POSE.victory,
];

type StrikerProps = {
  outfit: Outfit;
  /** Pose au repos. */
  rest: number;
  label: string;
  className?: string;
  /** Onde de choc dessinée derrière lui. */
  shock?: RefObject<HTMLElement | null>;
  onHit?: (count: number, finished: boolean) => void;
  onRest?: () => void;
};

/** Cheikh en tenue : on le touche, il frappe. */
export function Striker({
  outfit,
  rest,
  label,
  className = "",
  shock,
  onHit,
  onRest,
}: StrikerProps) {
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const [hits, setHits] = useState(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function hit() {
    const element = button.current;
    if (!element) return;
    const pose = COMBO[hits % COMBO.length] ?? POSE.jab;
    const finished = pose === POSE.victory;
    dress(element, sprite(outfit, pose));
    vibrate(finished ? 26 : 9);
    const sounds: Record<number, string> = {
      [POSE.victory]: "victoire",
      [POSE.signature]: `sig-${outfit}`,
      [POSE.rush]: "elan",
      [POSE.charge]: "charge",
    };
    play(sounds[pose] ?? "coup");
    onHit?.(hits + 1, finished);

    const gsap = motion();
    gsap?.fromTo(
      element,
      { x: pose === POSE.rush ? -26 : 14, scale: finished ? 1.12 : 1.05 },
      { x: 0, scale: 1, duration: 0.3, ease: "back.out(2.4)", clearProps: "transform" },
    );
    if (shock?.current) {
      gsap?.fromTo(
        shock.current,
        { scale: 0.25, opacity: 1 },
        {
          scale: finished ? 1.9 : 1.15,
          opacity: 0,
          duration: finished ? 0.6 : 0.34,
          ease: "power2.out",
          overwrite: true,
        },
      );
    }

    setHits(finished ? 0 : hits + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        dress(element, sprite(outfit, rest));
        setHits(0);
        onRest?.();
      },
      finished ? 1700 : 1100,
    );
  }

  return (
    <button
      ref={button}
      type="button"
      className={`ch tn ${className}`}
      style={sprite(outfit, rest)}
      data-n
      data-sound="off"
      aria-label={label}
      onClick={hit}
    />
  );
}
