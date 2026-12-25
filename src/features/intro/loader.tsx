"use client";

import { useEffect, useRef, useState } from "react";
import { CRAFT_IMAGES } from "@/components/game/images";
import { EXPLORER_POSE, stillUrl } from "@/components/game/sprite";
import type { Outfit } from "@/content/craft-slugs";
import { isPhone } from "@/lib/game/environment";
import { advance, KNOWN_KEY, LOADER_KEY } from "@/lib/game/loader";
import { ENTER_EVENT, MEET_EVENT } from "@/lib/game/meeting";
import { loadMotion, motion } from "@/lib/game/motion";
import { play, preload, wake } from "@/lib/game/sound";
import { read } from "@/lib/game/storage";
import { savesData, warm, warmInTurn } from "@/lib/game/warm";

export type LoaderCopy = { steps: string[]; ready: string; start: string };

type LoaderProps = { outfits: { outfit: Outfit; pose: number }[]; copy: LoaderCopy };

/**
 * Ce que la course attend, et le poids de chaque fichier dans la barre : seulement ce que cet
 * écran va montrer. À la première visite, les deux poses de Cheikh qui se présente en plus.
 */
function essentials(known: boolean): Array<[number, Promise<unknown>]> {
  const meeting = known
    ? []
    : [stillUrl("explo", EXPLORER_POSE.hello), stillUrl("explo", EXPLORER_POSE.talk)];
  const portrait = isPhone() ? stillUrl("full", 0) : "/jeu/heros.webp";
  return [
    [2, warm("/jeu/tenues/course.webp")],
    [1, warm(portrait)],
    ...[...meeting, ...CRAFT_IMAGES].map((url): [number, Promise<unknown>] => [1, warm(url)]),
    [2, document.fonts.ready],
    [2, loadMotion()],
    [1, known ? Promise.resolve() : preload(["pret", "salut"])],
  ];
}

/** Les autres tenues arrivent ensuite, une par une. Le combat charge les siennes en y entrant. */
function background(crafts: LoaderProps["outfits"]) {
  if (savesData()) return;
  void warmInTurn([
    ...crafts.map(({ outfit, pose }) => stillUrl(outfit, pose)),
    stillUrl("explo", EXPLORER_POSE.victory),
  ]);
}

/**
 * L'écran de chargement : Cheikh court au-dessus de la barre jusqu'à 100 %. À la première
 * visite, il attend un geste (qui autorise aussi le son), puis se présente ; ensuite, il
 * file et la page s'ouvre seule. lib/game/loader.ts décide s'il se montre.
 */
export function Loader({ outfits, copy }: LoaderProps) {
  const screen = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const runner = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLElement>(null);
  const count = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const leave = useRef<() => void>(undefined);
  const crafts = useRef(outfits);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.charge === undefined) return;
    const content = document.getElementById("contenu");
    if (content) content.inert = true;
    const known = read(KNOWN_KEY, false);
    const started = performance.now();
    let done = 0;
    let total = 0;
    for (const [weight, promise] of essentials(known)) {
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
      let flight = 0;
      const finish = () => {
        window.clearInterval(flight);
        delete root.dataset.charge;
        if (content) content.inert = false;
        try {
          sessionStorage.setItem(LOADER_KEY, "1");
        } catch {
          // Sans stockage de session, la course se rejouera : rien de grave.
        }
        background(crafts.current);
        window.dispatchEvent(new Event(known ? ENTER_EVENT : MEET_EVENT));
      };
      const gsap = motion();
      if (!gsap || !screen.current) return finish();
      flight = window.setInterval(() => {
        pose = (pose + 1) % 6;
        if (runner.current) runner.current.style.backgroundPosition = `${pose * 20}% 0`;
      }, 70);
      gsap.set(screen.current, { clipPath: "inset(0 0 0 0%)" });
      gsap
        .timeline({ onComplete: finish })
        .to(runner.current, { x: window.innerWidth * 0.7, duration: 0.42, ease: "power2.in" })
        .to(
          screen.current,
          { clipPath: "inset(0 0 0 100%)", duration: 0.34, ease: "power3.inOut" },
          0.2,
        );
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
      if (track.current) track.current.style.transform = `translateX(${value}%)`;
      if (bar.current) bar.current.style.transform = `translateX(${value - 100}%)`;
      if (count.current) count.current.textContent = `${Math.floor(value)} %`;
      setStep(Math.min(4, Math.floor(value / 22)));
      if (value < 100) frame = requestAnimationFrame(run);
      else if (known) exit();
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
        <div ref={track} className="cg-p">
          <span ref={runner} className="cg-c" />
        </div>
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
