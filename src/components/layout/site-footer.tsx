import { useTranslations } from "next-intl";
import { CommandBar } from "./command-bar";

/** La barre du bas : les commandes au clavier, dès 901 px. */
export function SiteFooter() {
  const t = useTranslations("commands");
  const enter = t("keys.enter");
  const shared = [
    { keys: [enter], label: t("open") },
    { keys: ["1", "2", "3"], label: t("pages") },
    { keys: ["J"], label: t("theme") },
    { keys: ["S"], label: t("sound") },
  ];
  return (
    <CommandBar
      label={t("label")}
      common={[{ keys: ["↑", "↓", "←", "→"], label: t("move") }, ...shared]}
      craft={[{ keys: ["←", "→"], label: t("nextCraft") }, ...shared]}
      service={[{ keys: ["←", "→"], label: t("nextService") }, ...shared]}
      back={{ keys: [t("keys.escape")], label: t("home") }}
      backToServices={{ keys: [t("keys.escape")], label: t("services") }}
    />
  );
}
