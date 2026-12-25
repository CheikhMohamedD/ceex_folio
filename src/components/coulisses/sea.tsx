"use client";

import { useEffect, useRef } from "react";
import { wave } from "@/lib/game/circuits";
import { isPhone } from "@/lib/game/environment";

/** La mer de circuits de La Boussole : deux lames, aux mêmes mesures que dans le jeu. */
export function Sea({ page }: { page: "journal" | "core" }) {
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let timer = 0;
    const draw = () => {
      if (!back.current || !front.current) return;
      const width = document.documentElement.clientWidth + 480;
      const unit = isPhone() ? 0.7 : Math.max(0.85, window.innerHeight / 860);
      wave(back.current, width, Math.round(330 * unit), {
        seed: 7,
        y: 96 * unit,
        amp: 82 * unit,
        step: 270 * unit,
        traces: 4,
        gap: 12,
        ground: "#182f4d",
        border: "",
        trace: "#34557a",
        node: "#182f4d",
        chips: ["#34557a", "#4a6f93"],
        pill: "#26496a",
      });
      wave(front.current, width, Math.round(210 * unit), {
        seed: 23,
        y: 74 * unit,
        amp: 58 * unit,
        step: 330 * unit,
        traces: 5,
        gap: 11,
        ground: "#16405a",
        border: "",
        trace: "#5d8fa3",
        node: "#16405a",
        chips: ["#5d8fa3", "#7fa9b4", "#e08a2c"],
        pill: "#2c6d80",
      });
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 120);
    };
    draw();
    window.addEventListener("resize", later);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", later);
    };
  }, []);

  return (
    <div className="mer" data-vue={page} aria-hidden="true">
      <canvas ref={back} />
      <canvas ref={front} />
    </div>
  );
}
