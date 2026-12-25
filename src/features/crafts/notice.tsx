"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "@/lib/game/motion";
import { ALL_SEEN_EVENT } from "./seen";

type NoticeProps = { homeHref: string; contactHref: string; text: string; action: string };

/** À la septième tenue vue : un mot de Cheikh et une invitation, neuf secondes au plus. */
export function Notice({ homeHref, contactHref, text, action }: NoticeProps) {
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const show = () => setFrom(window.location.pathname);
    window.addEventListener(ALL_SEEN_EVENT, show);
    return () => window.removeEventListener(ALL_SEEN_EVENT, show);
  }, []);

  useEffect(() => {
    if (from === null) return;
    motion()?.fromTo(
      box.current,
      { y: 60, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.3,
        ease: "back.out(1.5)",
        clearProps: "transform,opacity",
      },
    );
    const timer = window.setTimeout(() => setFrom(null), 9000);
    return () => window.clearTimeout(timer);
  }, [from]);

  // Il suit jusqu'à la roue, et s'efface ailleurs.
  if (from === null || (pathname !== from && pathname !== homeHref)) return null;
  return (
    <div ref={box} className="mot" role="status">
      <span>{text}</span>
      <Link className="btn or" href={contactHref} onClick={() => setFrom(null)}>
        {action}
      </Link>
    </div>
  );
}
