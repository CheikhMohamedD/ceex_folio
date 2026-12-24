"use client";

import { useCallback, useEffect, useRef } from "react";
import { wave } from "@/lib/game/circuits";
import { isPhone } from "@/lib/game/environment";
import { sky } from "@/lib/game/sky";
import { watchTheme } from "@/lib/theme";

/** Redessine un canvas au changement de taille et au passage du jour à la nuit. */
export function useDrawing(draw: () => void) {
  useEffect(() => {
    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 120);
    };
    draw();
    window.addEventListener("resize", later);
    const unwatch = watchTheme(draw);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", later);
      unwatch();
    };
  }, [draw]);
}

/** La mer de circuits, au pied de chaque page. */
export function Sea() {
  const element = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    if (!element.current) return;
    const phone = isPhone();
    const height = phone ? 190 : Math.max(136, Math.min(250, window.innerHeight * 0.42 - 128));
    wave(element.current, document.documentElement.clientWidth, height, {
      ...sky().sea,
      seed: 31,
      y: height > 180 ? 40 : 26,
      amp: height > 180 ? 26 : 14,
      step: phone ? 180 : 330,
      traces: phone ? 4 : 8,
      gap: 15,
    });
  }, []);
  useDrawing(draw);

  return <canvas ref={element} className="mer" aria-hidden />;
}
