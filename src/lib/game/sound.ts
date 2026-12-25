import { read, write } from "./storage";

/**
 * Les sons du jeu : un fichier par bruit dans public/son/, à remplacer un par un si besoin
 * (même nom, même rôle). Chaque appel choisit une variante et la joue à une hauteur un peu
 * différente : deux coups ne sonnent jamais pareil.
 */
const VARIANTS: Record<string, readonly string[]> = {
  coup: ["coup-1", "coup-2", "coup-3"],
  combo: ["coup-1", "coup-2", "coup-3"],
  lourd: ["lourd-1", "lourd-2"],
  elan: ["elan-1", "elan-2"],
  bip: ["bip-1", "bip-2", "bip-3"],
  pas: ["pas-1", "pas-2"],
  mal: ["mal-1", "mal-2"],
};

/** Les bruits de l'interface, prêts avant le premier geste. */
export const INTERFACE_SOUNDS = [
  "choix",
  "valide",
  "retour",
  "page",
  "souleve",
  "ouvre",
  "ferme",
  "cran",
  "bip-1",
  "bip-2",
  "bip-3",
  "pas-1",
  "pas-2",
  "pret",
  "salut",
] as const;

/** Le combat contre le flou, chargé en arrière-plan. */
export const FIGHT_SOUNDS = [
  "erreur",
  "jour",
  "nuit",
  "tampon",
  "question",
  "elan-1",
  "elan-2",
  "coup-1",
  "coup-2",
  "coup-3",
  "lourd-1",
  "lourd-2",
  "charge",
  "sort",
  "ko",
  "parade",
  "critique",
  "touche",
  "transforme",
  "victoire",
  "acquis",
  "sig-full",
  "sig-director",
  "sig-motion",
  "sig-graphic",
  "sig-code",
  "sig-devops",
  "sig-mobile",
  "menace",
  "rugit",
  "griffe",
  "souffle",
  "mal-1",
  "mal-2",
  "chute",
] as const;

/** Les bruits propres à La Boussole, en plus de ceux du combat. */
export const COMPASS_SOUNDS = ["niveau", "boss"] as const;

export type PlayOptions = {
  /** Volume, de 0 à 1. */
  volume?: number;
  /** Hauteur : 1 est celle du fichier. */
  pitch?: number;
  /** Retard, en secondes. */
  delay?: number;
};

type Ready = { buffer: AudioBuffer; start: number };

const MASTER = 0.85;
const MUTED_KEY = "muet";
export const SOUND_EVENT = "ceex-son";

const files = new Map<string, Promise<ArrayBuffer | null>>();
const ready = new Map<string, Ready>();
const last = new Map<string, string>();
let context: AudioContext | null = null;
let output: GainNode | null = null;
let muted = false;
let started = false;

/** Le fichier est téléchargé tôt, puis décodé au premier geste : avant, le son est refusé. */
export function preload(names: readonly string[]): Promise<unknown> {
  return Promise.all(
    names.map((name) => {
      let file = files.get(name);
      if (!file) {
        file = fetch(`/son/${name}.mp3`, { priority: "low" })
          .then((response) => (response.ok ? response.arrayBuffer() : null))
          .catch(() => null);
        files.set(name, file);
        if (context) void decode(name);
      }
      return file;
    }),
  );
}

async function decode(name: string): Promise<void> {
  const data = await files.get(name);
  if (!data || !context || ready.has(name)) return;
  try {
    const buffer = await context.decodeAudioData(data.slice(0));
    const samples = buffer.getChannelData(0);
    // Le MP3 commence par un court silence : on le saute, pour que le coup parte au contact.
    let i = 0;
    while (i < samples.length && Math.abs(samples[i]!) < 0.004) i++;
    ready.set(name, { buffer, start: Math.max(0, i / buffer.sampleRate - 0.002) });
  } catch {
    // Fichier illisible par ce navigateur : le jeu reste muet pour ce bruit.
  }
}

/** Ouvre l'audio. À appeler pendant un geste du visiteur (clic, touche, fin de toucher). */
export function wake(): void {
  if (!context) {
    if (!("AudioContext" in window)) return;
    context = new AudioContext({ latencyHint: "interactive" });
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -9;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.16;
    output = context.createGain();
    output.gain.value = muted ? 0 : MASTER;
    output.connect(compressor).connect(context.destination);
    for (const name of files.keys()) void decode(name);
  }
  if (context.state === "suspended") void context.resume();
}

export function play(name: string, { volume = 1, pitch = 1, delay = 0 }: PlayOptions = {}): void {
  if (muted || !context || !output) return;
  let chosen = name;
  const variants = VARIANTS[name];
  if (variants) {
    let i = Math.floor(Math.random() * variants.length);
    if (variants[i] === last.get(name)) i = (i + 1) % variants.length;
    chosen = variants[i]!;
    last.set(name, chosen);
  }
  const sound = ready.get(chosen);
  if (!sound) {
    // Pas encore là (réseau lent, économie de données) : il le sera la prochaine fois.
    void preload([chosen]);
    return;
  }
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = sound.buffer;
  source.playbackRate.value = pitch * (1 + (Math.random() - 0.5) * 0.07);
  gain.gain.value = volume;
  source.connect(gain).connect(output);
  source.start(context.currentTime + delay, sound.start);
}

export const isMuted = () => muted;

export function mute(value: boolean): void {
  muted = value;
  write(MUTED_KEY, value);
  if (output && context) {
    output.gain.setTargetAtTime(value ? 0 : MASTER, context.currentTime, 0.02);
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

/**
 * Branche l'audio sur la page, une seule fois. Au doigt, on attend la fin du geste : c'est
 * elle qui autorise le son, et le glissement n'est pas ralenti.
 */
export function startSound(): void {
  if (started) return;
  started = true;
  muted = read(MUTED_KEY, false);
  const options = { capture: true, passive: true } as const;
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "touch") wake();
    },
    options,
  );
  for (const type of ["keydown", "touchend", "click"]) window.addEventListener(type, wake, options);
  document.addEventListener("visibilitychange", () => {
    if (!context) return;
    void (document.hidden ? context.suspend() : context.resume());
  });
  window.dispatchEvent(new Event(SOUND_EVENT));
}
