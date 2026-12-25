/**
 * Le moteur de glissement du jeu. Ce qui le rend fiable au pouce :
 * - il suit le doigt dès 7 px et accepte un départ en biais (le pouce trace un arc) ;
 * - il mesure la vitesse sur les 100 dernières millisecondes, pas sur tout le geste ;
 * - une fois l'axe décidé, le navigateur ne peut plus reprendre le geste ;
 * - la zone la plus profonde gagne : une carte glisse avant sa page, une liste qui défile
 *   avant tout le reste.
 */
/** `distance` : part de la largeur à parcourir ; `speed` : vitesse (px/ms) d'un coup sec. */
export const SENSITIVITY = {
  douce: { distance: 0.3, speed: 0.55 },
  normale: { distance: 0.17, speed: 0.26 },
  vive: { distance: 0.09, speed: 0.13 },
} as const;
export type Sensitivity = keyof typeof SENSITIVITY;

/** Bande laissée au geste de retour du téléphone, de chaque côté, en pixels. */
const EDGE = 16;

export const settings: { sensitivity: Sensitivity; vibrate: boolean; pages: boolean } = {
  sensitivity: "normale",
  vibrate: true,
  pages: true,
};

/** 1 vers la suite, -1 vers le précédent, 0 : le geste est abandonné. */
export type Outcome = -1 | 0 | 1;

export type DragOptions = {
  axis?: "x" | "y";
  /** Faux : seulement au doigt. */
  mouse?: boolean;
  /** La zone accepte-t-elle ce geste, dans ce sens ? */
  accepts?: (target: Element, direction: number) => boolean;
  /** Longueur de référence du geste ; l'écran par défaut. */
  span?: () => number;
  onStart?: (direction: number) => void;
  onMove?: (distance: number) => void;
  /** Le geste est gagné (ou ne l'est plus) si le doigt se lève maintenant. */
  onArm?: (armed: boolean) => void;
  onEnd?: (outcome: Outcome, distance: number, speed: number) => void;
};

type Drag = {
  X: number;
  Y: number;
  target: Element;
  id: number;
  locked: boolean;
  direction: number;
  distance: number;
  samples: [time: number, position: number][];
  armed: boolean;
};

let owner: Drag | null = null;
let blockedUntil = 0;
let guarded = false;

export function vibrate(ms: number): void {
  if (settings.vibrate && "vibrate" in navigator) navigator.vibrate(ms);
}

/** Un glissé ne déclenche jamais le bouton sur lequel il a commencé. */
function guardClicks(): void {
  if (guarded) return;
  guarded = true;
  window.addEventListener(
    "click",
    (event) => {
      if (!event.isTrusted || performance.now() >= blockedUntil) return;
      event.stopPropagation();
      event.preventDefault();
    },
    true,
  );
}

/** Une zone qui défile déjà dans ce sens garde le geste. */
function scrolls(target: Element, limit: Element, axis: "x" | "y", direction: number): boolean {
  for (
    let node: Element | null = target;
    node && node !== limit && node !== document.body;
    node = node.parentElement
  ) {
    const horizontal = axis === "x";
    const room = horizontal
      ? node.scrollWidth - node.clientWidth
      : node.scrollHeight - node.clientHeight;
    const style = getComputedStyle(node);
    if (room < 4 || !/auto|scroll/.test(horizontal ? style.overflowX : style.overflowY)) continue;
    const position = horizontal ? node.scrollLeft : node.scrollTop;
    if (direction < 0 ? position < room - 2 : position > 2) return true;
  }
  return false;
}

/** Suit les glissés d'un élément ; rend la fonction qui débranche tout. */
export function drag(element: HTMLElement, options: DragOptions): () => void {
  guardClicks();
  const horizontal = (options.axis ?? "x") === "x";
  const abort = new AbortController();
  const { signal } = abort;
  let current: Drag | null = null;

  const threshold = () => SENSITIVITY[settings.sensitivity];
  const span = () => options.span?.() ?? (horizontal ? window.innerWidth : window.innerHeight);

  function begin(X: number, Y: number, target: Element, id: number) {
    current = {
      X,
      Y,
      target,
      id,
      locked: false,
      direction: 0,
      distance: 0,
      samples: [],
      armed: false,
    };
  }

  function move(X: number, Y: number, event: Event) {
    const g = current;
    if (!g) return;
    const dx = X - g.X;
    const dy = Y - g.Y;
    const along = horizontal ? dx : dy;
    const across = Math.abs(horizontal ? dy : dx);
    const size = Math.abs(along);
    if (!g.locked) {
      if (owner && owner !== g) {
        current = null;
        return;
      }
      if (Math.max(size, across) < 7) return;
      const direction = Math.sign(along);
      if (size >= across * (horizontal ? 0.72 : 1.05)) {
        const refused =
          scrolls(g.target, element, horizontal ? "x" : "y", direction) ||
          (options.accepts && !options.accepts(g.target, direction));
        if (refused) {
          current = null;
          return;
        }
        g.locked = true;
        g.direction = direction;
        owner = g;
        options.onStart?.(direction);
      } else {
        if (across > 14) current = null;
        return;
      }
    }
    if (event.cancelable) event.preventDefault();
    g.distance = along - g.direction * 7;
    g.samples.push([event.timeStamp, along]);
    while (g.samples.length > 2 && event.timeStamp - g.samples[0]![0] > 100) g.samples.shift();
    const armed = Math.abs(g.distance) > threshold().distance * span();
    if (armed !== g.armed) {
      g.armed = armed;
      if (armed) vibrate(7);
      options.onArm?.(armed);
    }
    options.onMove?.(g.distance);
  }

  function release(cancelled: boolean, event?: Event) {
    const g = current;
    if (!g) return;
    current = null;
    if (owner === g) owner = null;
    if (!g.locked) return;
    blockedUntil = performance.now() + 320;
    const first = g.samples[0];
    const final = g.samples[g.samples.length - 1];
    const now = event?.timeStamp ?? performance.now();
    const speed =
      first && final && g.samples.length > 1 && now - final[0] < 90
        ? (final[1] - first[1]) / Math.max(8, final[0] - first[0])
        : 0;
    let outcome: Outcome = 0;
    if (!cancelled) {
      const same = Math.sign(speed) === Math.sign(g.distance);
      const flicked = Math.abs(speed) > threshold().speed && same && Math.abs(g.distance) > 10;
      const pulledBack = !same && Math.abs(speed) > 0.3;
      if (flicked || (g.armed && !pulledBack)) outcome = -Math.sign(g.distance) as Outcome;
    }
    options.onArm?.(false);
    options.onEnd?.(outcome, g.distance, cancelled ? 0 : speed);
  }

  /** Au ras du bord, le geste appartient au téléphone : c'est son « retour ». */
  const fromEdge = (x: number) =>
    horizontal && (x < EDGE || x > document.documentElement.clientWidth - EDGE);
  const inField = (target: EventTarget | null) =>
    target instanceof Element && target.closest("input,textarea,select,[contenteditable]");

  element.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length > 1) return release(true);
      const touch = event.changedTouches[0];
      if (!touch || inField(event.target) || !(event.target instanceof Element)) return;
      if (fromEdge(touch.clientX)) return;
      begin(touch.clientX, touch.clientY, event.target, touch.identifier);
    },
    { passive: true, signal },
  );
  element.addEventListener(
    "touchmove",
    (event) => {
      const touch = [...event.changedTouches].find((item) => item.identifier === current?.id);
      if (touch) move(touch.clientX, touch.clientY, event);
    },
    { passive: false, signal },
  );
  element.addEventListener("touchend", (event) => release(false, event), { signal });
  element.addEventListener("touchcancel", () => release(true), { signal });

  if (options.mouse !== false) {
    element.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType === "touch" || event.button || inField(event.target)) return;
        if (event.target instanceof Element) {
          begin(event.clientX, event.clientY, event.target, event.pointerId);
        }
      },
      { signal },
    );
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch" || event.pointerId !== current?.id) return;
        if (!event.buttons) release(true);
        else move(event.clientX, event.clientY, event);
      },
      { signal },
    );
    window.addEventListener(
      "pointerup",
      (event) => {
        if (event.pointerType !== "touch" && event.pointerId === current?.id) release(false, event);
      },
      { signal },
    );
    element.addEventListener(
      "dragstart",
      (event) => {
        if (current) event.preventDefault();
      },
      { signal },
    );
  }

  return () => {
    if (owner === current) owner = null;
    current = null;
    abort.abort();
  };
}

/** Résistance au bout : on sent la limite sans être bloqué. */
export const elastic = (distance: number, max = 90) =>
  Math.sign(distance) * max * (1 - Math.exp(-Math.abs(distance) / (max * 2.2)));
