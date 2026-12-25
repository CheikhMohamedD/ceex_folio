"use client";

import { useEffect } from "react";
import type { GameState } from "@/lib/compass-game/state";
import { readGame, restoreGame, writeGame } from "./actions";
import { GAME_MARKUP } from "./engine/markup";
import { createStore } from "./store";

/**
 * La Boussole : un jeu entier, animé hors de React. La page pose son balisage, puis le
 * moteur prend la main et n'est jamais relancé. Il ne se charge qu'ici, dans le navigateur.
 */
let started = false;

async function start(initial: GameState) {
  const { startGame } = await import("./engine/game");
  startGame(createStore(initial, { write: writeGame, read: readGame }), {
    restore(file) {
      const form = new FormData();
      form.set("file", file);
      return restoreGame(null, form);
    },
  });
}

export function CompassGame({ initial }: { initial: GameState }) {
  useEffect(() => {
    // En développement, React monte deux fois : le jeu, lui, ne démarre qu'une fois.
    if (started) return;
    started = true;
    void start(initial);
  }, [initial]);
  return <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: GAME_MARKUP }} />;
}
