"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { readCommands, subscribeCommands, type Command } from "@/lib/game/commands";

type CommandBarProps = {
  label: string;
  /** Commandes de la roue et des autres écrans, puis celles d'une fiche de métier. */
  common: Command[];
  craft: Command[];
  back: Command;
};

const none = () => null;

/** Les écrans du jeu, où les flèches déplacent le viseur. Ailleurs, elles font défiler. */
const SCREEN = /^\/(?:$|metiers\/|projets(?:\/|$)|contact(?:\/parcours)?$)/;

/** Au clavier, ce qui marche ici, maintenant. */
export function CommandBar({ label, common, craft, back }: CommandBarProps) {
  const pathname = usePathname().replace(/^\/(?:fr|en)(?=\/|$)/, "") || "/";
  const imposed = useSyncExternalStore(subscribeCommands, readCommands, none);
  const [, ...withoutArrows] = common;
  const reading = SCREEN.test(pathname) ? common : withoutArrows;
  const page = pathname.startsWith("/metiers/") ? craft : reading;
  const commands = imposed ?? (pathname === "/" ? page : [...page, back]);

  return (
    <footer className="cmd" aria-label={label}>
      {commands.map((command) => (
        <span key={command.label}>
          {command.keys.map((key) => (
            <kbd key={key}>{key}</kbd>
          ))}
          {command.label}
        </span>
      ))}
    </footer>
  );
}
