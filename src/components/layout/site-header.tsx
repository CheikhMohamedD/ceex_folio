import { useLocale, useTranslations } from "next-intl";
import { HudButtons } from "@/components/game/hud-buttons";
import { Icon } from "@/components/game/icon";
import { Link } from "@/i18n/link";
import { localizedPath } from "@/i18n/paths";
import type { Locale } from "@/i18n/routing";
import { Logo } from "./logo";
import { MenuLink } from "./menu-link";

/** L'en-tête du jeu : les trois écrans, puis Cheikh, le ciel et le son. */
export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const screens = [
    { href: "/", section: "/metiers", label: t("crafts"), icon: <Icon name="compass" /> },
    { href: "/projets", section: "/projets", label: t("projects"), icon: <Icon name="folders" /> },
    {
      href: "/contact",
      section: "/contact",
      label: t("contact"),
      icon: <Icon name="message-bolt" />,
    },
  ];

  return (
    <header className="menu">
      <Link className="marque" href="/" aria-label={t("home")}>
        <Logo />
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
