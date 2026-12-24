import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Arena } from "@/features/arena/arena";
import { arenaCopy } from "@/features/arena/copy";
import { PlainPath } from "@/features/arena/plain-path";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact/parcours">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "contact.guided.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternates(locale, "/contact/parcours"),
  };
}

/** Porte 2 : cadrer son projet en neuf questions, neuf coups contre le flou. */
export default async function GuidedPathPage({ params }: PageProps<"/[locale]/contact/parcours">) {
  const locale = await pageLocale(params);
  return (
    <>
      <Arena
        copy={await arenaCopy()}
        exitHref={localizedPath("/contact", locale)}
        homeHref={localizedPath("/", locale)}
      />
      <PlainPath />
    </>
  );
}
