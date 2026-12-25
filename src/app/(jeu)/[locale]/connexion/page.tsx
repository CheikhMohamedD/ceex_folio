import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SubmitButton } from "@/components/coulisses/action-form";
import { Door } from "@/components/coulisses/door";
import { Icon } from "@/components/coulisses/icon";
import { signInWithGitHub } from "@/features/auth/actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "connexion.meta" });
  return { title: { absolute: t("title") } };
}

/** Porte des Coulisses : un seul bouton, « Continuer avec GitHub ». En français seulement. */
export default async function SignInPage() {
  const t = await getTranslations({ locale: "fr", namespace: "connexion" });
  return (
    <Door eyebrow={t("masthead")} title={t("title")} text={t("text")}>
      <form action={signInWithGitHub}>
        <SubmitButton className="btn or" pendingLabel={t("pending")}>
          <Icon name="lock" />
          {t("button")}
        </SubmitButton>
      </form>
    </Door>
  );
}
