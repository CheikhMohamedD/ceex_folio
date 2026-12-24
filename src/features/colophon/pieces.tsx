import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Icon } from "@/components/game/icon";
import { Striker } from "@/components/game/striker";
import { Link } from "@/i18n/link";

/** Les pièces du jeu, avec leurs vraies fonctions : tout ce qui est ici marche. */
export async function Pieces() {
  const t = await getTranslations("colophon.pieces");
  const demos: Record<
    "fighter" | "buttons" | "gear" | "keys" | "quest" | "folder" | "stamp" | "fog",
    ReactNode
  > = {
    fighter: (
      <span className="pi-h">
        <Striker outfit="full" rest={0} label={t("fighter.label")} />
      </span>
    ),
    buttons: (
      <span className="pi-r">
        <Link className="btn or" href="/contact/parcours" prefetch={false}>
          <Icon name="swords" />
          {t("buttons.main")}
        </Link>
        <Link className="btn" href="/projets">
          {t("buttons.other")}
        </Link>
      </span>
    ),
    gear: (
      <ul className="outils">
        <li>Next.js</li>
        <li>PostgreSQL</li>
        <li>Figma</li>
      </ul>
    ),
    keys: (
      <span className="pi-r" aria-hidden>
        {["←", "→", "J", "S"].map((key) => (
          <kbd key={key}>{key}</kbd>
        ))}
      </span>
    ),
    quest: (
      <span className="quetes">
        <Link href="/projets/seetkofii" data-n data-sound="ouvre">
          <Icon name="stack-2" />
          <span>
            <b>Seetkofii</b>
            {t("quest.demo")}
          </span>
        </Link>
      </span>
    ),
    folder: (
      <Link className="mini t-rouille" href="/projets/ferme-jambar" data-n data-sound="ouvre">
        <span className="ong">
          <Icon name="device-mobile" />
          <b>Ferme Jambar</b>
        </span>
        <span>{t("folder.demo")}</span>
      </Link>
    ),
    stamp: (
      <span className="pi-r">
        <span className="tampon">{t("stamp.demo")}</span>
      </span>
    ),
    fog: (
      <span className="pi-h pi-f" aria-hidden>
        <span className="fl vit" />
      </span>
    ),
  };

  return (
    <ul className="pieces">
      {(Object.keys(demos) as (keyof typeof demos)[]).map((key) => (
        <li key={key}>
          <div className="pi">{demos[key]}</div>
          <b>{t(`${key}.name`)}</b>
          <span>{t(`${key}.text`)}</span>
        </li>
      ))}
    </ul>
  );
}
