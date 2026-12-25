"use client";

import { useEffect, useRef } from "react";
import { isPhone, reducedMotion } from "@/lib/game/environment";
import { savesData } from "@/lib/game/warm";

/**
 * Les braises de La Boussole, derrière les pages des Coulisses. Un décor : ni au téléphone,
 * ni sans WebGL, ni quand on demande moins de mouvement ou moins de données.
 */
export function Embers() {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isPhone() || reducedMotion() || savesData()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const timer = window.setTimeout(async () => {
      const { FX } = await import("./engine/effects.js");
      if (gone || !place.current || !FX.gl) return;
      const embers = FX.braises(place.current);
      embers?.start();
      stop = () => embers?.stop();
    }, 600);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      stop?.();
    };
  }, []);
  return <div id="ambiance" ref={place} aria-hidden="true" />;
}
