"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/game/icon";
import { read } from "@/lib/game/storage";
import { DRAFT_KEY, EMPTY, firstOpen, parseDraft, RECAP } from "./journey";

type DoorButtonProps = {
  href: string;
  labels: { start: string; resume: string; review: string };
};

/** L'entrée du combat ; elle rappelle un brief déjà commencé sur cet appareil. */
export function DoorButton({ href, labels }: DoorButtonProps) {
  const [label, setLabel] = useState(labels.start);

  useEffect(() => {
    const { answers } = parseDraft(read(DRAFT_KEY, null));
    const begun = Object.keys(EMPTY).some((field) => answers[field as keyof typeof answers]);
    // Lu après l'hydratation : le serveur ne connaît pas le brouillon du visiteur.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(!begun ? labels.start : firstOpen(answers) < RECAP ? labels.resume : labels.review);
  }, [labels]);

  return (
    <Link className="btn or" href={href} data-n>
      <Icon name="swords" />
      <span>{label}</span>
    </Link>
  );
}
