import {
  dress,
  explorer,
  EXPLORER_POSE,
  EXPLORER_URL,
  FOG_URL,
  HIT_URL,
  outfitUrl,
  POSE,
  sprite,
  stillUrl,
} from "@/components/game/sprite";
import type { Outfit } from "@/content/craft-slugs";
import { type Point } from "@/lib/game/circuits";
import { isPhone, reducedMotion } from "@/lib/game/environment";
import { motion } from "@/lib/game/motion";
import { play } from "@/lib/game/sound";
import { warm } from "@/lib/game/warm";
import { createEffects } from "./effects";

/** Les éléments de la scène, posés par arena.tsx. */
export type StageElements = {
  arena: HTMLElement;
  scene: HTMLElement;
  effects: HTMLCanvasElement;
  numbers: HTMLElement;
  combo: HTMLElement;
  flash: HTMLElement;
  hero: HTMLElement;
  heroSprite: HTMLElement;
  foe: HTMLElement;
  foeBody: HTMLElement;
  fog: HTMLElement;
};

const PARTS = [
  "arena",
  "scene",
  "effects",
  "numbers",
  "combo",
  "flash",
  "hero",
  "heroSprite",
  "foe",
  "foeBody",
  "fog",
] as const satisfies readonly (keyof StageElements)[];

/** Les pièces de la scène, repérées par data-part dans l'arène. */
export function stageParts(root: HTMLElement): StageElements {
  return Object.fromEntries(
    PARTS.map((name) => [name, root.querySelector(`[data-part="${name}"]`)]),
  ) as StageElements;
}

export type StageCopy = { vague: string; foggy: string; critical: string; explorer: string };

type HeroPose =
  "guard" | "rush" | "jab" | "upper" | "heel" | "listen" | "victory" | "charge" | "hit";

/** Les six images du flou : guette, rugit, griffe, souffle, encaisse, à genoux. */
const FOG = { lurk: 0, roar: 1, claw: 2, breathe: 3, hurt: 4, kneel: 5 } as const;
/** Les poses « touché » de toutes les tenues sont sur une seule planche (4 × 2). */
const HIT_ORDER = ["full", "director", "motion", "graphic", "code", "devops", "mobile", ""];

const OUTFIT_POSE: Record<Exclude<HeroPose, "hit">, number> = {
  guard: POSE.guard,
  rush: POSE.rush,
  jab: POSE.jab,
  upper: POSE.signature,
  heel: POSE.signature,
  listen: POSE.guard,
  victory: POSE.victory,
  charge: POSE.charge,
};

export type StrikeKind = "combo" | "heavy" | "final";

const COLOR: Record<StrikeKind, string> = {
  combo: "#eab04c",
  heavy: "#e2623a",
  final: "#7fc3cf",
};
const FOG_COLOR = "#c4cedb";
const CREAM = "#fff1cf";

/** Le combat est quitté ou relancé pendant un coup : la suite de l'enchaînement s'arrête. */
class Interrupted extends Error {}

/**
 * La chorégraphie du combat contre le flou : Cheikh frappe, le flou encaisse, bloque et
 * riposte. Rien ici ne connaît les questions ; arena.tsx décide quoi jouer.
 */
export function createStage(e: StageElements, copy: StageCopy) {
  const fx = createEffects(e.effects);
  let outfit: Outfit | "" = "";
  let fight = 0;
  let turn = 0;
  let hurtTimer = 0;
  let lurkTimer = 0;

  const wait = async (ms: number) => {
    const mine = fight;
    await new Promise((resolve) => setTimeout(resolve, reducedMotion() ? Math.min(ms, 60) : ms));
    if (mine !== fight) throw new Interrupted();
  };

  const center = (element: Element, fx = 0.5, fy = 0.5): Point => {
    const a = element.getBoundingClientRect();
    const b = e.scene.getBoundingClientRect();
    return [a.left - b.left + a.width * fx, a.top - b.top + a.height * fy];
  };

  const sheets = new Set<string>();
  let wanted: HeroPose = "guard";
  /** La planche a déjà servi : avant le premier coup, l'image seule de la garde suffit. */
  let fought = false;

  /** Vrai si la planche est là ; sinon elle se charge, et la pose demandée revient ensuite. */
  function ready(url: string): boolean {
    if (sheets.has(url)) return true;
    void warm(url).then((loaded) => {
      if (!loaded || sheets.has(url)) return;
      sheets.add(url);
      if (e.heroSprite.isConnected) pose(wanted);
    });
    return false;
  }

  function pose(name: HeroPose) {
    wanted = name;
    const sheet = name === "hit" ? HIT_URL : outfit ? outfitUrl(outfit) : EXPLORER_URL;
    if (!ready(sheet) || (name === "guard" && !fought)) {
      // Réseau lent : la garde, une image de 25 Ko, en attendant les autres poses.
      e.heroSprite.className = "ch une";
      e.heroSprite.style.backgroundImage = `url(${stillUrl(outfit || "explo", 0)})`;
      return;
    }
    fought = true;
    if (name === "hit") {
      const index = HIT_ORDER.indexOf(outfit);
      e.heroSprite.className = "ch tc";
      e.heroSprite.style.backgroundImage = `url(${HIT_URL})`;
      e.heroSprite.style.setProperty("--px", String(index % 4));
      e.heroSprite.style.setProperty("--py", String(Math.floor(index / 4)));
    } else if (outfit) {
      e.heroSprite.className = "ch tn";
      dress(e.heroSprite, sprite(outfit, OUTFIT_POSE[name]));
    } else {
      e.heroSprite.className = "ch";
      dress(e.heroSprite, explorer(EXPLORER_POSE[name]));
    }
  }

  function fog(state: number) {
    e.fog.style.setProperty("--px", String(state % 3));
    e.fog.style.setProperty("--py", String(Math.floor(state / 3)));
    e.fog.classList.toggle("vit", state === FOG.lurk);
    // Tant qu'il guette sans avoir frappé, son image seule suffit : rien ne change à l'écran.
    void warm(FOG_URL).then((loaded) => {
      const lurking = e.fog.classList.contains("vit") && !e.fog.classList.contains("pret");
      if (!lurking) e.fog.classList.toggle("pret", loaded);
    });
  }

  function shake(force: number) {
    motion()?.fromTo(
      e.scene,
      { x: -force, y: force * 0.5 },
      {
        x: 0,
        y: 0,
        duration: 0.45,
        ease: "elastic.out(1.4,.22)",
        overwrite: true,
        clearProps: "transform",
      },
    );
  }

  function flash(color: string, duration = 0.3) {
    motion()?.fromTo(
      e.flash,
      { opacity: 0.75, background: color },
      { opacity: 0, duration, ease: "power2.out", overwrite: true },
    );
  }

  function number(target: HTMLElement, text: string, className: string) {
    const [x, y] = center(target, target === e.hero ? 0.42 : 0.5, 0.24);
    const label = document.createElement("span");
    label.className = className;
    label.textContent = text;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
    e.numbers.append(label);
    const gsap = motion();
    if (!gsap) {
      setTimeout(() => label.remove(), 900);
      return;
    }
    gsap
      .timeline({ onComplete: () => label.remove() })
      .fromTo(
        label,
        { y: 20, scale: 1.9, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2)" },
      )
      .to(label, { y: -58, opacity: 0, duration: 0.6, ease: "power2.in" }, 0.55);
  }

  function combo(content: number | string) {
    const word = typeof content === "string";
    const mark = document.createElement("b");
    mark.textContent = content ? String(content) : "";
    e.combo.replaceChildren(mark);
    e.combo.classList.toggle("mot-c", word);
    e.combo.classList.toggle("on", Boolean(content));
    if (content) {
      motion()?.fromTo(
        mark,
        { scale: 1.7 },
        { scale: 1, duration: 0.16, ease: "power3.out", overwrite: true },
      );
    }
  }

  /** Déplace un combattant ; se termine même si l'animation est coupée. */
  const move = (target: HTMLElement, x: number, duration: number, ease: string, y = 0) =>
    new Promise<void>((resolve) => {
      const gsap = motion();
      if (!gsap) return resolve();
      gsap.to(target, { x, y, duration, ease, overwrite: true, onComplete: resolve });
      setTimeout(resolve, duration * 1000 + 400);
    });
  const dash = (x: number, duration: number, ease: string, y = 0) =>
    move(e.hero, x, duration, ease, y);

  /** Image de vitesse : la pose reste une fraction de seconde derrière lui. */
  function afterimage() {
    const gsap = motion();
    if (!gsap) return;
    const ghost = document.createElement("div");
    ghost.className = "ar-p moi fant";
    ghost.style.transform = e.hero.style.transform;
    const image = e.heroSprite.cloneNode() as HTMLElement;
    image.classList.add("rem");
    ghost.append(image);
    e.hero.before(ghost);
    gsap.fromTo(
      ghost,
      { opacity: 0.6 },
      { opacity: 0, duration: 0.26, ease: "power1.out", onComplete: () => ghost.remove() },
    );
  }

  /**
   * Le monstre encaisse : image de choc, corps chassé en arrière et écrasé, brume
   * arrachée, éclair blanc plus long sur les gros coups.
   */
  function hurt(force: number) {
    fog(FOG.hurt);
    window.clearTimeout(hurtTimer);
    hurtTimer = window.setTimeout(() => fog(FOG.lurk), 190 + force * 130);
    e.fog.classList.remove("hit");
    void e.fog.offsetWidth;
    e.fog.classList.add("hit");
    setTimeout(() => e.fog.classList.remove("hit"), force < 1.5 ? 55 : 120);
    motion()?.fromTo(
      e.fog,
      {
        x: 14 + 26 * force,
        skewX: -5 * force,
        scaleY: 1 - 0.05 * force,
        scaleX: 1 + 0.04 * force,
      },
      {
        x: 0,
        skewX: 0,
        scaleY: 1,
        scaleX: 1,
        duration: 0.34 + force * 0.1,
        ease: "elastic.out(1,.42)",
        overwrite: true,
        clearProps: "transform",
      },
    );
    fx.shreds(...center(e.fog, 0.52, 0.4), Math.round(3 + force * 3));
  }

  function impact(x: number, y: number, color: string, force: number) {
    const at = center(e.foeBody, x, y);
    fx.sparks(...at, color, Math.round(9 * force), 0.7 + force * 0.2);
    fx.ring(...at, CREAM, 70 + 55 * force, 0.3 + force * 0.06);
    hurt(force);
    shake(3 + force * 4);
  }

  async function chargeUp(color: string, ms: number) {
    pose("charge");
    play("charge");
    e.hero.classList.add("plein");
    e.hero.style.setProperty("--c", color);
    const [x, y] = center(e.heroSprite, 0.41, 0.68);
    fx.ring(x, y, color, 170, 0.55);
    fx.sparks(x, y, color, 16, 0.55);
    try {
      await wait(ms / 2);
      fx.ring(x, y, CREAM, 120, 0.4);
      await wait(ms / 2);
    } finally {
      e.hero.classList.remove("plein");
    }
  }

  const reach = () =>
    Math.max(
      30,
      e.foe.getBoundingClientRect().left +
        e.foe.offsetWidth * 0.3 -
        e.hero.getBoundingClientRect().left -
        e.hero.offsetWidth * 0.74,
    );

  async function rushIn(far: number) {
    pose("rush");
    play("elan");
    const arrival = dash(far, 0.14, "power4.in");
    for (let i = 0; i < 3; i++) {
      afterimage();
      await wait(40);
    }
    await arrival;
    await wait(0);
  }

  async function goHome() {
    pose("rush");
    await dash(0, 0.2, "power2.inOut");
    motion()?.set(e.hero, { clearProps: "transform" });
    e.hero.style.zIndex = "";
    pose("guard");
    await wait(120);
    combo("");
  }

  /** Lève le flou d'une part du coup : la barre et la brume suivent (--f, --v). */
  type Lift = (share: number) => void;

  async function strike(
    kind: StrikeKind,
    {
      label,
      critical,
      move: signature,
      lift,
    }: { label: string; critical: boolean; move: string; lift: Lift },
  ) {
    const color = COLOR[kind];
    const far = reach();
    const signatureSound = outfit ? `sig-${outfit}` : "lourd";
    e.hero.style.zIndex = "3";

    if (kind === "final" || critical) {
      await chargeUp(color, kind === "final" ? 720 : 460);
      if (signature) combo(signature);
      await rushIn(far);
      pose("jab");
      play("coup");
      impact(0.34, 0.42, "#efe3cb", 1.2);
      lift(0.2);
      await wait(95);
      pose("upper");
      play(signatureSound);
      void dash(far + 10, 0.14, "power2.out", -e.hero.offsetHeight * 0.07);
      fx.traces(center(e.heroSprite, 0.7, 0.45), center(e.foeBody, 0.5, 0.4), color, 7, 4);
      fx.surge(color);
      fx.slash(...center(e.foeBody, 0.35, 0.5), "#ffe2a0", 165);
      impact(0.42, 0.36, color, 3);
      lift(0.4);
      await wait(130);
      play("critique", { delay: 0.02 });
      play("mal", { delay: 0.05 });
      flash("rgb(255 236 196)", 0.28);
      impact(0.5, 0.3, "#eab04c", 3.4);
      lift(0.4);
      number(e.foe, critical ? copy.critical : label, "moi crit");
      await wait(430);
    } else if (kind === "heavy") {
      await rushIn(far);
      pose("upper");
      play("lourd");
      void dash(far + 12, 0.16, "power2.out", -e.hero.offsetHeight * 0.1);
      fx.slash(...center(e.foeBody, 0.35, 0.5), "#ffe2a0", 165);
      impact(0.38, 0.4, color, 2.4);
      lift(0.45);
      combo(1);
      await wait(210);
      afterimage();
      pose("heel");
      play(signatureSound);
      play("mal", { delay: 0.06, volume: 0.8 });
      void dash(far + 4, 0.14, "power2.in");
      await wait(70);
      impact(0.45, 0.3, "#eab04c", 3);
      flash("rgb(255 226 160)", 0.22);
      lift(0.55);
      combo(2);
      number(e.foe, label, "moi");
      await wait(300);
    } else {
      await rushIn(far);
      // Cinq coups en moins d'une demi-seconde, puis le coup signature.
      const poses: HeroPose[] = ["jab", "guard", "jab", "heel", "jab"];
      for (let i = 0; i < poses.length; i++) {
        pose(poses[i]!);
        play("combo", { pitch: 1 + i * 0.035, volume: 0.85 });
        void dash(far + (i % 2 ? 0 : 12), 0.05, "none");
        impact(
          0.28 + ((i * 37) % 30) / 100,
          0.26 + ((i * 53) % 40) / 100,
          i % 2 ? "#efe3cb" : color,
          0.9,
        );
        lift(0.12);
        combo(i + 1);
        if (i % 2 === 0) afterimage();
        await wait(84);
      }
      pose("upper");
      play(signatureSound);
      play("mal", { delay: 0.05, volume: 0.8 });
      void dash(far + 8, 0.14, "power2.out", -e.hero.offsetHeight * 0.08);
      fx.slash(...center(e.foeBody, 0.36, 0.5), "#ffe2a0", 140);
      impact(0.4, 0.36, color, 2.4);
      lift(0.4);
      combo(6);
      number(e.foe, label, "moi");
      await wait(290);
    }
    await goHome();
  }

  /** Réponse trop vague : le coup est bloqué, et le flou rend la pareille. */
  async function counter(onHit: () => void) {
    const far = reach();
    e.hero.style.zIndex = "3";
    pose("rush");
    play("elan");
    await dash(far, 0.16, "power4.in");
    await wait(0);
    pose("jab");
    play("parade");
    {
      const at = center(e.foeBody, 0.34, 0.44);
      fx.sparks(...at, FOG_COLOR, 12, 0.7);
      fx.ring(...at, FOG_COLOR, 90, 0.3);
    }
    shake(4);
    await dash(far * 0.55, 0.16, "power2.out");
    await wait(0);
    pose("guard");
    fog(FOG.roar);
    play("rugit");
    shake(6);
    motion()?.fromTo(
      e.fog,
      { scale: 0.97 },
      {
        scale: 1.06,
        duration: 0.3,
        ease: "power2.out",
        overwrite: true,
        transformOrigin: "58% 98%",
      },
    );
    fx.shreds(...center(e.fog, 0.3, 0.3), 6, -1);
    await wait(430);

    const clawing = turn++ % 2 === 0;
    e.foe.style.zIndex = "4";
    if (clawing) {
      void move(e.foe, -Math.max(20, far * 0.38), 0.16, "power4.in");
      await wait(110);
      fog(FOG.claw);
      play("griffe");
      await wait(70);
      fx.claws(...center(e.heroSprite, 0.48, 0.48), e.hero.offsetHeight * 0.42);
    } else {
      fog(FOG.breathe);
      play("souffle");
      fx.gust(center(e.fog, 0.24, 0.36), center(e.heroSprite, 0.3, 0.5), e.hero.offsetHeight * 0.8);
      await wait(260);
    }
    pose("hit");
    play("touche");
    onHit();
    number(e.hero, clawing ? copy.vague : copy.foggy, "lui");
    flash("rgb(150 170 200)", 0.3);
    shake(13);
    e.hero.classList.add("hit");
    setTimeout(() => e.hero.classList.remove("hit"), 110);
    {
      const at = center(e.heroSprite, 0.46, 0.45);
      fx.sparks(...at, FOG_COLOR, 18, 0.9);
      fx.ring(...at, "#e9dfc6", 150, 0.45);
    }
    await dash(isPhone() ? -10 : -Math.min(60, e.hero.offsetWidth * 0.16), 0.22, "power3.out");
    await wait(clawing ? 160 : 380);
    void move(e.foe, 0, 0.34, "power2.out").then(() => {
      motion()?.set(e.foe, { clearProps: "transform" });
      e.foe.style.zIndex = "";
    });
    fog(FOG.lurk);
    await dash(0, 0.26, "power2.out");
    motion()?.set(e.hero, { clearProps: "transform" });
    e.hero.style.zIndex = "";
    await wait(0);
    pose("guard");
  }

  /** Le projet choisi habille le combattant. */
  async function transform(next: Outfit | "", name: string) {
    if (next === outfit) return;
    // La nouvelle tenue se télécharge pendant la charge.
    void warm(next ? outfitUrl(next) : EXPLORER_URL);
    await chargeUp("#eab04c", 420);
    play("transforme");
    await wait(430);
    flash(CREAM, 0.4);
    const [x, y] = center(e.heroSprite, 0.41, 0.6);
    fx.ring(x, y, CREAM, 240, 0.6);
    fx.sparks(x, y, "#eab04c", 34, 1.1);
    outfit = next;
    pose("charge");
    combo(name || copy.explorer);
    motion()?.fromTo(
      e.heroSprite,
      { scale: 1.16 },
      { scale: 1, duration: 0.4, ease: "back.out(2)", clearProps: "transform" },
    );
    await wait(620);
    combo("");
  }

  /** Le monstre tombe à genoux, la brume se déchire : dessous, c'était la boussole. */
  async function lift(quick: boolean) {
    window.clearTimeout(hurtTimer);
    pose("guard");
    if (!quick) {
      fog(FOG.kneel);
      play("chute");
      shake(10);
      await wait(900);
    }
    const [x, y] = center(e.foeBody, 0.5, 0.4);
    flash(CREAM, 0.5);
    fx.sparks(x, y, "#eab04c", 50, 1.4);
    fx.ring(x, y, "#ffe2a0", 300, 0.8);
    fx.shreds(x, y, 18, 1);
    fx.shreds(x, y, 12, -1);
    e.foeBody.classList.add("leve");
    play(quick ? "acquis" : "victoire");
    pose("victory");
    await wait(260);
  }

  const guarded = async (action: () => Promise<void>): Promise<boolean> => {
    try {
      await action();
      return true;
    } catch (error) {
      if (error instanceof Interrupted) return false;
      throw error;
    }
  };

  return {
    pose,
    /** Entrée en scène, au début ou en reprenant le combat. */
    enter(next: Outfit | "") {
      fight += 1;
      outfit = next;
      combo("");
      fog(FOG.lurk);
      pose("guard");
      e.foeBody.classList.remove("leve");
      play("menace");
      const gsap = motion();
      gsap?.fromTo(
        e.hero,
        { x: -260, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, ease: "power4.out", clearProps: "transform,opacity" },
      );
      gsap?.fromTo(
        e.foe,
        { x: 200, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          ease: "power3.out",
          delay: 0.1,
          clearProps: "transform,opacity",
        },
      );
    },
    /** Le flou revient quand on corrige une réponse. */
    returnFog() {
      e.foeBody.classList.remove("leve");
      fog(FOG.lurk);
    },
    strike: (...args: Parameters<typeof strike>) => guarded(() => strike(...args)),
    counter: (...args: Parameters<typeof counter>) => guarded(() => counter(...args)),
    transform: (...args: Parameters<typeof transform>) => guarded(() => transform(...args)),
    lift: (...args: Parameters<typeof lift>) => guarded(() => lift(...args)),
    /** Il s'impatiente quand on ne répond pas. */
    impatience(active: boolean) {
      window.clearInterval(lurkTimer);
      if (!active) return;
      lurkTimer = window.setInterval(() => {
        if (document.hidden) return;
        fog(FOG.roar);
        play("menace", { volume: 0.7 });
        fx.shreds(...center(e.fog, 0.4, 0.3), 4, -1);
        window.setTimeout(() => fog(FOG.lurk), 620);
      }, 14000);
    },
    leave() {
      fight += 1;
      window.clearTimeout(hurtTimer);
      window.clearInterval(lurkTimer);
      fx.stop();
      motion()?.killTweensOf([e.hero, e.foe, e.fog, e.scene]);
      for (const element of [e.hero, e.foe, e.fog, e.scene]) element.style.transform = "";
      e.numbers.replaceChildren();
      e.hero.classList.remove("plein", "hit");
    },
  };
}

export type Stage = ReturnType<typeof createStage>;

/** L'image du brief : la pose de victoire de la tenue choisie, ou l'explorateur. */
export function victoryPortrait(outfit: Outfit | "") {
  return outfit
    ? { url: outfitUrl(outfit), columns: 3, rows: 2, pose: POSE.victory }
    : { url: EXPLORER_URL, columns: 4, rows: 4, pose: EXPLORER_POSE.victory };
}
