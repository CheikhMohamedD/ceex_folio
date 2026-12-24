"use client";

import { useEffect, useRef, useState } from "react";
import { EXPLORER_URL, outfitUrl } from "@/components/game/sprite";
import { CRAFT_IMAGES } from "@/components/game/images";
import { reducedMotion } from "@/lib/game/environment";
import { advance, KNOWN_KEY, LOADER_KEY } from "@/lib/game/loader";
import { MEET_EVENT } from "@/lib/game/meeting";
import { loadMotion, motion } from "@/lib/game/motion";
import { FIGHT_SOUNDS, INTERFACE_SOUNDS, play, preload, wake } from "@/lib/game/sound";
import { read } from "@/lib/game/storage";

export type LoaderCopy = { steps: string[]; ready: string; start: string };

const image = (url: string) =>
  new Promise<void>((resolve) => {
    const file = new Image();
    file.onload = file.onerror = () => resolve();
    file.src = url;
  });

/** Ce que la course attend, et le poids de chaque fichier dans la barre. */
function essentials(): Array<[number, Promise<unknown>]> {
  return [
    [2, image("/jeu/tenues/course.webp")],
    [6, image(EXPLORER_URL)],
    [1, image("/jeu/heros.webp")],
    ...CRAFT_IMAGES.map((url): [number, Promise<unknown>] => [1, image(url)]),
    [3, image(outfitUrl("full"))],
    [2, document.fonts.ready],
    [2, loadMotion()],
    [5, preload(INTERFACE_SOUNDS)],
  ];
}

/** Le reste arrive en arrière-plan, une image après l'autre, sauf économie de données. */
function background() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  void preload(FIGHT_SOUNDS);
  const queue = [
    "/jeu/flou.webp",
    ...(["motion", "graphic", "code", "devops", "mobile", "director"] as const).map(outfitUrl),
  ];
  const next = () => {
    const url = queue.shift();
    if (url) void image(url).then(next);
  };
  next();
}

/**
 * L'écran de chargement : Cheikh court au-dessus de la barre jusqu'à 100 %. À la première
 * visite, il attend un geste (qui autorise aussi le son), puis se présente ; ensuite, il
 * file et la page s'ouvre seule. lib/game/loader.ts décide s'il se montre.
 */
export function Loader({ copy }: { copy: LoaderCopy }) {
  const screen = useRef<HTMLDivElement>(null);
  const runner = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLElement>(null);
  const count = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const leave = useRef<() => void>(undefined);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.charge === undefined) return;
    const content = document.getElementById("contenu");
    if (content) content.inert = true;
    const known = read(KNOWN_KEY, false);
    const started = performance.now();
    let done = 0;
    let total = 0;
    for (const [weight, promise] of essentials()) {
      total += weight;
      void Promise.resolve(promise).then(() => (done += weight));
    }

    let frame = 0;
    let value = 0;
    let last = 0;
    let stride = 0;
    let pose = 0;
    let gone = false;

    const exit = () => {
      if (gone) return;
      gone = true;
      const finish = () => {
        delete root.dataset.charge;
        if (content) content.inert = false;
        try {
          sessionStorage.setItem(LOADER_KEY, "1");
        } catch {
          // Sans stockage de session, la course se rejouera : rien de grave.
        }
        background();
        if (!known) window.dispatchEvent(new Event(MEET_EVENT));
      };
      const gsap = motion();
      if (!gsap || !screen.current) return finish();
      gsap
        .timeline({ onComplete: finish })
        .to(runner.current, { x: window.innerWidth * 0.6, duration: 0.34, ease: "power2.in" })
        .to(screen.current, { opacity: 0, duration: 0.2, ease: "none" }, 0.2);
    };
    leave.current = () => {
      wake();
      window.setTimeout(() => play("pret"), 60);
      exit();
    };

    const run = (time: number) => {
      const seconds = Math.min(0.05, (time - (last || time)) / 1000);
      last = time;
      const patience = performance.now() - started > 9000;
      const next = advance(value, patience ? 100 : (done / total) * 100, seconds, { hurry: known });
      if (next > value + 0.02 || next >= 100) stride += seconds;
      value = next;
      if (stride > 0.085 && runner.current) {
        stride = 0;
        pose = (pose + 1) % 6;
        runner.current.style.backgroundPosition = `${pose * 20}% 0`;
        if (pose % 3 === 0) play("pas", { volume: 0.8 });
      }
      if (runner.current) runner.current.style.left = `${value}%`;
      if (bar.current) bar.current.style.width = `${value}%`;
      if (count.current) count.current.textContent = `${Math.floor(value)} %`;
      setStep(Math.min(4, Math.floor(value / 22)));
      if (value < 100) frame = requestAnimationFrame(run);
      else if (known || reducedMotion()) exit();
      else setWaiting(true);
    };
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
      if (content) content.inert = false;
    };
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const go = () => leave.current?.();
    window.addEventListener("keydown", go, { once: true });
    window.addEventListener("pointerup", go, { once: true });
    return () => {
      window.removeEventListener("keydown", go);
      window.removeEventListener("pointerup", go);
    };
  }, [waiting]);

  return (
    <div ref={screen} className="charge" role="status" data-sound="off">
      <p className="cg-m" aria-hidden>
        CEEXFOLIO
      </p>
      <div className="cg-r" aria-hidden>
        <span ref={runner} className="cg-c" />
        <div className="cg-b">
          <i ref={bar} />
        </div>
      </div>
      <p className="cg-t">
        <b ref={count} aria-hidden>
          0 %
        </b>
        <span>{waiting ? copy.ready : copy.steps[step]}</span>
      </p>
      <button
        type="button"
        className="cg-go"
        hidden={!waiting}
        ref={(button) => {
          if (waiting) button?.focus({ preventScroll: true });
        }}
      >
        {copy.start}
      </button>
    </div>
  );
}
