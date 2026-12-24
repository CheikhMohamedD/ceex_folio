"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/game/icon";
import { MEET_EVENT } from "@/lib/game/meeting";
import { isMuted, mute, play, SOUND_EVENT } from "@/lib/game/sound";
import { chooseTheme, currentTheme, watchTheme, type Theme } from "@/lib/theme";

function subscribeSound(onChange: () => void) {
  window.addEventListener(SOUND_EVENT, onChange);
  return () => window.removeEventListener(SOUND_EVENT, onChange);
}

type HudButtonsProps = {
  labels: Record<"meet" | "toDay" | "toNight" | "mute" | "unmute", string>;
};

/** Parler à Cheikh, passer du jour à la nuit, couper le son. Au clavier : J et S. */
export function HudButtons({ labels }: HudButtonsProps) {
  const theme = useSyncExternalStore<Theme>(watchTheme, currentTheme, () => "dark");
  const muted = useSyncExternalStore(subscribeSound, isMuted, () => false);
  const day = theme === "light";

  return (
    <>
      <button
        type="button"
        aria-label={labels.meet}
        title={labels.meet}
        onClick={() => window.dispatchEvent(new Event(MEET_EVENT))}
      >
        <Icon name="message-circle" />
      </button>
      <button
        type="button"
        data-key="j"
        data-sound="off"
        aria-label={day ? labels.toNight : labels.toDay}
        title={day ? labels.toNight : labels.toDay}
        onClick={() => {
          chooseTheme(day ? "dark" : "light");
          play(day ? "nuit" : "jour");
        }}
      >
        <Icon name={day ? "moon" : "sun"} />
      </button>
      <button
        type="button"
        data-key="s"
        data-sound="off"
        className="b-son"
        aria-label={muted ? labels.unmute : labels.mute}
        title={muted ? labels.unmute : labels.mute}
        onClick={() => {
          mute(!muted);
          if (muted) play("valide");
        }}
      >
        <Icon name={muted ? "volume-off" : "volume"} />
      </button>
    </>
  );
}
