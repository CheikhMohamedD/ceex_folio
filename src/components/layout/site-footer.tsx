import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/link";
import { SITE } from "@/lib/site";
import { CommandBar } from "./command-bar";

/** Le reste du site, hors du jeu : services, blog, colophon, GitHub. */
export function MoreLinks({ className }: { className: string }) {
  const t = useTranslations("footer");
  return (
    <nav className={className} aria-label={t("label")}>
      <Link href="/services">{t("services")}</Link>
      <Link href="/blog">{t("blog")}</Link>
      {/* Le colophon n'existe qu'en français, à /colophon : lien direct, sans préfixe. Jamais
          préchargé : depuis l'anglais, la mise en page racine change de langue et Next
          relançait la requête sans fin. */}
      <NextLink href="/colophon" hrefLang="fr" prefetch={false}>
        {t("colophon")}
      </NextLink>
      <a href={SITE.github}>{t("github")}</a>
    </nav>
  );
}

/** La barre du bas : les commandes au clavier et les liens du site, dès 901 px. */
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
      back={{ keys: [t("keys.escape")], label: t("home") }}
    >
      <MoreLinks className="cmd-l" />
    </CommandBar>
  );
}
