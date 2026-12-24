import { getTranslations } from "next-intl/server";
import type { DirectFormCopy } from "./direct-form";
import type { ContactCopy } from "./form-parts";
import type { ContactErrorKey } from "./fields";

const ERROR_KEYS = [
  "required",
  "tooShort",
  "tooLong",
  "email",
  "whatsapp",
  "contactRequired",
  "choice",
] as const satisfies readonly ContactErrorKey[];

const FORM_ERRORS = ["captcha", "rateLimited", "unavailable", "invalid", "network"] as const;

const record = <Key extends string>(keys: readonly Key[], value: (key: Key) => string) =>
  Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<Key, string>;

/** Textes communs aux deux portes, calculés côté serveur et passés aux formulaires. */
export async function contactCopy(): Promise<ContactCopy> {
  const t = await getTranslations("contact");
  return {
    fields: {
      name: t("fields.name"),
      email: t("fields.email"),
      whatsapp: t("fields.whatsapp"),
      whatsappHint: t("fields.whatsappHint"),
      contactHint: t("fields.contactHint"),
      honeypot: t("fields.honeypot"),
    },
    errors: record(ERROR_KEYS, (key) => t(`errors.${key}`)),
    formErrors: record(FORM_ERRORS, (key) => t(`formErrors.${key}`)),
  };
}

export async function directFormCopy(): Promise<DirectFormCopy> {
  const t = await getTranslations("contact");
  return {
    ...(await contactCopy()),
    message: t("fields.message"),
    messageHint: t("fields.messageHint"),
    submit: t("direct.submit"),
    sending: t("direct.sending"),
  };
}
