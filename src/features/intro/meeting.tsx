"use client";

import { Compass, Folders, Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useDrawing } from "@/components/game/sea";
import { dress, explorer, EXPLORER_POSE, POSE, sprite } from "@/components/game/sprite";
import type { Outfit } from "@/content/craft-slugs";
import { wave } from "@/lib/game/circuits";
import { coarsePointer, isPhone, reducedMotion } from "@/lib/game/environment";
import { KNOWN_KEY, VISITOR_NAME_KEY } from "@/lib/game/loader";
import { MEET_EVENT } from "@/lib/game/meeting";
import { motion } from "@/lib/game/motion";
import { sky } from "@/lib/game/sky";
import { play } from "@/lib/game/sound";
import { read, write } from "@/lib/game/storage";
import { typeOut } from "@/lib/game/typewriter";

type MeetingCopy = Record<
  | "label"
  | "name"
  | "skip"
  | "hello"
  | "who"
  | "crafts"
  | "ask"
  | "field"
  | "itsMe"
  | "later"
  | "welcome"
  | "welcomeName"
  | "project"
  | "seeProjects"
  | "walk",
  string
>;

type MeetingProps = {
  outfits: Outfit[];
  links: { fight: string; projects: string; crafts: string };
  copy: MeetingCopy;
};

const STEPS = ["hello", "who", "crafts", "ask", "welcome"] as const;

/**
 * La rencontre, comme dans un jeu de rôle : Cheikh salue, se présente, essaie ses tenues,
 * demande un prénom, puis propose trois chemins. Le prénom reste sur l'appareil.
 */
export function MeetingDialog({ outfits, links, copy }: MeetingProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const finishLine = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [written, setWritten] = useState(false);
  const [name, setName] = useState("");

  const current = STEPS[step] ?? "hello";
  const text =
    current === "welcome" && name ? copy.welcomeName.replace("{name}", name) : copy[current];

  const draw = useCallback(() => {
    if (!open || !ground.current) return;
    const phone = isPhone();
    wave(ground.current, window.innerWidth, Math.round(window.innerHeight * 0.34), {
      ...sky().sea,
      seed: 41,
      y: 30,
      amp: 20,
      step: phone ? 190 : 320,
      traces: phone ? 4 : 8,
      gap: 15,
    });
  }, [open]);
  useDrawing(draw);

  useEffect(() => {
    const meet = () => {
      setName(read(VISITOR_NAME_KEY, ""));
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(MEET_EVENT, meet);
    return () => window.removeEventListener(MEET_EVENT, meet);
  }, []);

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.focus({ preventScroll: true });
    }
  }, [open]);

  // Une réplique : la pose, le texte qui s'écrit, puis ce que le visiteur peut faire.
  useEffect(() => {
    const element = hero.current;
    if (!open || !element || !line.current) return;
    play(current === "hello" ? "salut" : "valide", { volume: current === "hello" ? 1 : 0.5 });
    let parade = 0;
    if (current === "crafts") {
      let index = 0;
      const next = () => {
        const outfit = outfits[index++ % outfits.length];
        if (!outfit) return;
        element.className = "ch tn";
        dress(element, sprite(outfit, index % 2 ? POSE.victory : POSE.charge));
        play("cran");
        motion()?.fromTo(
          element,
          { scale: 1.08 },
          { scale: 1, duration: 0.24, ease: "back.out(2)" },
        );
      };
      next();
      parade = window.setInterval(next, reducedMotion() ? 1600 : 620);
    } else {
      element.className = "ch";
      const pose = { hello: "hello", who: "talk", ask: "talk", welcome: "victory" } as const;
      dress(element, explorer(EXPLORER_POSE[pose[current]]));
      const gsap = motion();
      if (current === "hello") {
        gsap?.fromTo(
          element,
          { x: -window.innerWidth * 0.6 },
          { x: 0, duration: 0.62, ease: "power3.out", clearProps: "transform" },
        );
      } else {
        gsap?.fromTo(
          element,
          { y: 10 },
          { y: 0, duration: 0.22, ease: "back.out(3)", clearProps: "transform" },
        );
      }
    }
    const finish = typeOut(line.current, text, { onDone: () => setWritten(true) });
    finishLine.current = finish;
    return () => {
      window.clearInterval(parade);
      finishLine.current = null;
      finish();
    };
    // Le prénom se fige quand on passe à la réplique suivante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step]);

  function go(target: number) {
    setWritten(false);
    setStep(target);
  }

  function next() {
    if (!written) finishLine.current?.();
    else if (current !== "ask" && current !== "welcome") go(step + 1);
  }

  function close(href?: string) {
    write(KNOWN_KEY, true);
    const finish = () => {
      dialog.current?.close();
      setOpen(false);
      setWritten(false);
      if (href) router.push(href);
    };
    const gsap = motion();
    if (!gsap || !dialog.current) return finish();
    gsap.to(dialog.current, {
      opacity: 0,
      duration: 0.22,
      onComplete: () => {
        finish();
        gsap.set(dialog.current, { clearProps: "opacity" });
      },
    });
  }

  function answer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("prenom") ?? "")
      .trim()
      .slice(0, 40);
    write(VISITOR_NAME_KEY, value);
    setName(value);
    go(step + 1);
  }

  return (
    // Toute la scène avance d'une réplique au clic ou à Entrée, comme une boîte de dialogue
    // de jeu ; les vrais choix restent des boutons.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      className="rc"
      tabIndex={-1}
      aria-label={copy.label}
      onCancel={(event) => {
        event.preventDefault();
        play("retour");
        close();
      }}
      onClick={(event) => {
        if (!(event.target as Element).closest("button, input, form")) next();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if ((event.target as Element).closest("button, input")) return;
        event.preventDefault();
        next();
      }}
    >
      {open ? (
        <>
          <div className="rc-s">
            <canvas ref={ground} className="rc-sol" aria-hidden />
            <div className="rc-c" aria-hidden>
              <i className="om" />
              <span ref={hero} className="ch" />
            </div>
            <button type="button" className="btn" data-sound="retour" onClick={() => close()}>
              {copy.skip}
            </button>
          </div>
          <div className="rc-b">
            <b className="rc-n">{copy.name}</b>
            <p className="sr-only" aria-live="polite">
              {text}
            </p>
            <p ref={line} className="rc-t" aria-hidden />
            <div className="rc-a">
              {written && current === "ask" ? (
                <form onSubmit={answer}>
                  <input
                    ref={(input) => {
                      if (!coarsePointer()) input?.focus();
                    }}
                    type="text"
                    name="prenom"
                    maxLength={40}
                    autoComplete="given-name"
                    placeholder={copy.field}
                    aria-label={copy.field}
                    defaultValue={name}
                  />
                  <button type="submit" className="btn or">
                    {copy.itsMe}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setName("");
                      go(step + 1);
                    }}
                  >
                    {copy.later}
                  </button>
                </form>
              ) : null}
              {written && current === "welcome" ? (
                <>
                  <button
                    ref={(button) => button?.focus()}
                    type="button"
                    className="btn or"
                    onClick={() => close(links.fight)}
                  >
                    <Swords aria-hidden />
                    {copy.project}
                  </button>
                  <button type="button" className="btn" onClick={() => close(links.projects)}>
                    <Folders aria-hidden />
                    {copy.seeProjects}
                  </button>
                  <button type="button" className="btn" onClick={() => close(links.crafts)}>
                    <Compass aria-hidden />
                    {copy.walk}
                  </button>
                </>
              ) : null}
            </div>
            {written && current !== "ask" && current !== "welcome" ? (
              <i className="rc-f" aria-hidden />
            ) : null}
          </div>
        </>
      ) : null}
    </dialog>
  );
}
