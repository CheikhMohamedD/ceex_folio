"use client";

import { useCallback, useRef } from "react";
import { useDrawing } from "@/components/game/sea";
import { wave } from "@/lib/game/circuits";
import { isPhone } from "@/lib/game/environment";
import { sky } from "@/lib/game/sky";

/** Le sol de circuits d'une scène, le même que celui de la rencontre. */
export function SceneGround() {
  const ground = useRef<HTMLCanvasElement>(null);
  const draw = useCallback(() => {
    const box = ground.current?.parentElement;
    if (!ground.current || !box?.clientWidth) return;
    const phone = isPhone();
    wave(ground.current, box.clientWidth, Math.round(box.clientHeight * 0.36), {
      ...sky().sea,
      seed: 41,
      y: 30,
      amp: 20,
      step: phone ? 190 : 320,
      traces: phone ? 4 : 8,
      gap: 15,
    });
  }, []);
  useDrawing(draw);
  return <canvas ref={ground} className="rc-sol" />;
}
