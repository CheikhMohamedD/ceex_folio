import { canvas, dot, lengthOf, slice, stroke, type Point } from "@/lib/game/circuits";
import { reducedMotion } from "@/lib/game/environment";

type Ctx = CanvasRenderingContext2D;
type Effect = { time: number; duration: number; draw: (c: Ctx, t: number, dt: number) => void };

const MIST = ["#8fa0b8", "#6b7d97", "#c4cedb", "#e9dfc6"] as const;

function polygon(c: Ctx, points: readonly Point[]) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** Trajet d'une trace de circuit entre deux points, coude à 45° compris. */
function route(a: Point, b: Point, shift: number): Point[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1] + shift;
  const s = Math.sign(dx);
  const k = Math.min(Math.abs(dy), Math.abs(dx) * 0.5);
  const x = a[0] + (dx - s * k) * 0.45;
  const y = a[1] + Math.sign(dy) * k;
  return [a, [x, a[1]], [x + s * k, y], [b[0], y]];
}

/**
 * Les effets du combat, sur un seul canvas : traces de circuit, éclats, ondes, tranchants,
 * lambeaux de brume. La boucle ne tourne que tant qu'un effet est en vie.
 */
export function createEffects(element: HTMLCanvasElement) {
  let effects: Effect[] = [];
  let frame = 0;
  let last = 0;

  function loop(now: number) {
    const w = element.clientWidth;
    const h = element.clientHeight;
    const c = canvas(element, w, h);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    effects = effects.filter((effect) => {
      effect.time += dt;
      if (effect.time < 0) return true;
      effect.draw(c, Math.min(1, effect.time / effect.duration), dt);
      return effect.time < effect.duration;
    });
    c.globalAlpha = 1;
    if (effects.length > 0) frame = requestAnimationFrame(loop);
    else {
      frame = 0;
      c.clearRect(0, 0, w, h);
    }
  }

  function add(duration: number, draw: Effect["draw"], delay = 0) {
    if (reducedMotion()) return;
    effects.push({ time: -delay, duration, draw });
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  return {
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      effects = [];
    },

    traces(from: Point, to: Point, color: string, count: number, width = 3) {
      for (let i = 0; i < count; i++) {
        const o = i - (count - 1) / 2;
        const path = route([from[0], from[1] + o * 7], to, o * 15);
        const length = lengthOf(path);
        add(
          0.52,
          (c, t) => {
            const e = t * 1.5;
            const cut = slice(path, length * Math.max(0, e - 0.55), length * Math.min(1, e));
            c.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
            const tip = cut[cut.length - 1];
            if (cut.length < 2 || !tip) return;
            stroke(c, cut, color, width);
            dot(c, tip, width + 2.5, "#fff6de", color, 2.4);
          },
          i * 0.035,
        );
      }
    },

    sparks(x: number, y: number, color: string, count: number, force = 1) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * 6.3;
        const speed = (120 + Math.random() * 330) * force;
        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed - 120;
        let X = x;
        let Y = y;
        const r = 2 + Math.random() * 4;
        const round = Math.random() > 0.5;
        add(0.5 + Math.random() * 0.45, (c, t, dt) => {
          X += vx * dt;
          Y += vy * dt;
          vx *= 0.995;
          vy += 620 * dt;
          c.globalAlpha = 1 - t * t;
          if (round) return dot(c, [X, Y], r, color);
          c.fillStyle = color;
          c.save();
          c.translate(X, Y);
          c.rotate(t * 7);
          c.fillRect(-r, -r, r * 2, r * 2);
          c.restore();
        });
      }
    },

    ring(x: number, y: number, color: string, radius = 150, duration = 0.5) {
      add(duration, (c, t) => {
        const r = radius * (1 - (1 - t) ** 3);
        c.globalAlpha = 1 - t;
        c.strokeStyle = color;
        c.lineWidth = 10 * (1 - t) + 1;
        polygon(
          c,
          Array.from({ length: 8 }, (_, i): Point => {
            const a = Math.PI / 8 + (i * Math.PI) / 4;
            return [x + Math.cos(a) * r, y + Math.sin(a) * r];
          }),
        );
        c.stroke();
      });
    },

    slash(x: number, y: number, color: string, radius = 130) {
      add(0.3, (c, t) => {
        c.globalAlpha = 1 - t * 0.7;
        c.strokeStyle = color;
        c.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          c.lineWidth = (14 - i * 5) * (1 - t);
          c.beginPath();
          const a = -1.9 + t * 2.6;
          c.arc(x - 30, y, radius - i * 13, a - 1.1, a, false);
          c.stroke();
        }
      });
    },

    /** La déferlante : quatorze traces balaient l'arène. */
    surge(color: string, duration = 0.55) {
      const w = element.clientWidth;
      const h = element.clientHeight;
      for (let i = 0; i < 14; i++) {
        const y = h * (0.12 + i * 0.052);
        const m = (i % 2 ? 1 : -1) * (14 + i * 3);
        const path: Point[] = [
          [-20, y],
          [w * 0.3, y],
          [w * 0.3 + Math.abs(m), y + m],
          [w * 0.66, y + m],
          [w * 0.66 + Math.abs(m), y],
          [w + 20, y],
        ];
        const length = lengthOf(path);
        add(
          duration,
          (c, t) => {
            const e = t * 1.7;
            const cut = slice(path, length * Math.max(0, e - 0.7), length * Math.min(1, e));
            c.globalAlpha = 1;
            if (cut.length > 1) stroke(c, cut, i % 4 === 1 ? "#efe3cb" : color, 5);
          },
          i * 0.018,
        );
      }
    },

    /** Lambeaux de brume arrachés au monstre. */
    shreds(x: number, y: number, count: number, direction = 1) {
      for (let i = 0; i < count; i++) {
        let X = x;
        let Y = y;
        let vx = direction * (90 + Math.random() * 330);
        let vy = -60 - Math.random() * 230;
        const r = 10 + Math.random() * 20;
        const start = Math.random() * 6;
        add(0.6 + Math.random() * 0.5, (c, t, dt) => {
          X += vx * dt;
          Y += vy * dt;
          vx *= 0.97;
          vy += 260 * dt;
          c.globalAlpha = (1 - t) * 0.9;
          c.fillStyle = MIST[i % 4]!;
          polygon(
            c,
            Array.from({ length: 6 }, (_, k): Point => {
              const a = start + k * 1.047 + t * 3;
              const q = r * (1 - t * 0.5) * (k % 2 ? 0.62 : 1);
              return [X + Math.cos(a) * q, Y + Math.sin(a) * q];
            }),
          );
          c.fill();
        });
      }
    },

    /** Trois griffures en travers de l'écran. */
    claws(x: number, y: number, size: number) {
      for (let i = 0; i < 3; i++) {
        add(
          0.42,
          (c, t) => {
            const o = (i - 1) * size * 0.24;
            const e = Math.min(1, t * 3.2);
            const fade = 1 - Math.max(0, (t - 0.45) / 0.55);
            c.globalAlpha = fade;
            c.fillStyle = i === 1 ? "#fff6de" : "#c4cedb";
            const x0 = x + size * 0.75 + o;
            const y0 = y - size;
            const x1 = x0 - size * 1.5 * e;
            const y1 = y0 + size * 2 * e;
            const w = size * 0.085 * fade;
            polygon(c, [
              [x0, y0],
              [(x0 + x1) / 2 + w, (y0 + y1) / 2 + w * 0.5],
              [x1, y1],
              [(x0 + x1) / 2 - w, (y0 + y1) / 2 - w * 0.5],
            ]);
            c.fill();
          },
          i * 0.03,
        );
      }
    },

    /** Le souffle du flou : une bourrasque de brume, du monstre vers Cheikh. */
    gust(from: Point, to: Point, spread: number, duration = 0.8) {
      for (let i = 0; i < 34; i++) {
        const y0 = from[1] + (Math.random() - 0.5) * 24;
        const y1 = to[1] + (Math.random() - 0.5) * spread;
        const r = 14 + Math.random() * 34;
        const f = 1.25 + Math.random() * 0.2;
        add(
          duration * (0.5 + Math.random() * 0.35),
          (c, t) => {
            c.globalAlpha = Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.75;
            c.fillStyle = MIST[(i * 3) % 4]!;
            c.beginPath();
            const x = from[0] + (to[0] - from[0]) * t * f;
            c.ellipse(x, y0 + (y1 - y0) * t, r * (1.2 + t), r * (0.45 + t * 0.5), 0, 0, 7);
            c.fill();
          },
          Math.random() * duration * 0.5,
        );
      }
    },
  };
}

export type Effects = ReturnType<typeof createEffects>;
