import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/game/icon";
import { Scene } from "@/components/game/scene";
import { Link } from "@/i18n/link";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

/** Page introuvable : le flou tient la place, un seul chemin de retour. */
export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <Scene who="fog" speaker={t("speaker")} title={t("heading")} text={<p>{t("text")}</p>}>
      <Link className="btn or" href="/">
        <Icon name="compass" />
        {t("back")}
      </Link>
    </Scene>
  );
}
