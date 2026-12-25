"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { readCommands, subscribeCommands, type Command } from "@/lib/game/commands";

type CommandBarProps = {
  label: string;
  /** Commandes de la roue et des autres écrans, puis celles des fiches. */
  common: Command[];
  craft: Command[];
  service: Command[];
  back: Command;
  backToServices: Command;
};

const none = () => null;

/** Au clavier, ce qui marche ici, maintenant. */
export function CommandBar({
  label,
  common,
  craft,
  service,
  back,
  backToServices,
}: CommandBarProps) {
  const pathname = usePathname().replace(/^\/(?:fr|en)(?=\/|$)/, "") || "/";
  const imposed = useSyncExternalStore(subscribeCommands, readCommands, none);
  const page = () => {
    if (pathname === "/") return common;
    if (pathname.startsWith("/metiers/")) return [...craft, back];
    if (pathname.startsWith("/services/")) return [...service, backToServices];
    return [...common, back];
  };
  const commands = imposed ?? page();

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
