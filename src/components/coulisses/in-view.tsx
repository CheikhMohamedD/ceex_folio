"use client";

import { useEffect, useRef } from "react";

/** Au téléphone, chapitres et onglets défilent : celui qui est ouvert se montre toujours. */
export function InView({ current }: { current: string }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const strip = mark.current?.parentElement;
    const open = strip?.querySelector<HTMLElement>("[aria-current]");
    if (!strip || !open) return;
    strip.scrollLeft = open.offsetLeft - (strip.clientWidth - open.offsetWidth) / 2;
  }, [current]);
  return <span ref={mark} hidden />;
}
