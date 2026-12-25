"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Breakdown } from "@/components/game/breakdown";
import { BREAKDOWN } from "@/content/breakdown";

/** Une page du site casse : l'en-tête et la navigation restent, on propose de réessayer. */
export default function SiteError({ error, reset }: { error: Error; reset: () => void }) {
  const english = /^\/en(\/|$)/.test(usePathname());
  useEffect(() => console.error(error), [error]);
  return (
    <Breakdown
      copy={BREAKDOWN[english ? "en" : "fr"]}
      homeHref={english ? "/en" : "/"}
      onRetry={reset}
    />
  );
}
