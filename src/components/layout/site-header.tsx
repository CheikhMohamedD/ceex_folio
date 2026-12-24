import { Compass, Folders, MessageCircleMore } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { HudButtons } from "@/components/game/hud-buttons";
import { Link } from "@/i18n/link";
import { localizedPath } from "@/i18n/paths";
import type { Locale } from "@/i18n/routing";
import { LocaleSwitch } from "./locale-switch";
import { MenuLink } from "./menu-link";

/** L'en-tête du jeu : les trois écrans, puis la langue, Cheikh, le ciel et le son. */
export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const screens = [
    { href: "/", section: "/metiers", label: t("crafts"), icon: <Compass aria-hidden /> },
    { href: "/projets", section: "/projets", label: t("projects"), icon: <Folders aria-hidden /> },
    {
      href: "/contact",
      section: "/contact",
      label: t("contact"),
      icon: <MessageCircleMore aria-hidden />,
    },
  ];

  return (
    <header className="menu">
      <Link className="marque" href="/" aria-label={t("home")}>
        {t("brand").toUpperCase()}
      </Link>
      <nav aria-label={t("label")}>
        {screens.map((screen, index) => (
          <MenuLink
            key={screen.href}
            href={localizedPath(screen.href, locale)}
            section={screen.section}
          >
            <kbd aria-hidden>{index + 1}</kbd>
            {screen.icon}
            {screen.label}
          </MenuLink>
        ))}
      </nav>
      <div className="hud">
        <p className="dispo">
          <i aria-hidden />
          {t("available")}
        </p>
        <LocaleSwitch
          target={locale === "fr" ? "en" : "fr"}
          short={t("switchToShort")}
          label={t("switchLabel")}
        />
        <HudButtons
          labels={{
            meet: t("meet"),
            toDay: t("toDay"),
            toNight: t("toNight"),
            mute: t("mute"),
            unmute: t("unmute"),
          }}
        />
      </div>
    </header>
  );
}
