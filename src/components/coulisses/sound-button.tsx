"use client";

import { useSyncExternalStore } from "react";
import { isMuted, mute, play, SOUND_EVENT } from "@/lib/game/sound";
import { Icon } from "./icon";

function subscribe(onChange: () => void) {
  window.addEventListener(SOUND_EVENT, onChange);
  return () => window.removeEventListener(SOUND_EVENT, onChange);
}

export function SoundButton({ label }: { label: string }) {
  const muted = useSyncExternalStore(subscribe, isMuted, () => false);
  return (
    <button
      type="button"
      className="son"
      aria-pressed={!muted}
      aria-label={label}
      data-sound="off"
      onClick={() => {
        mute(!muted);
        if (muted) play("valide");
      }}
    >
      <Icon name={muted ? "volume-off" : "volume"} />
    </button>
  );
}
