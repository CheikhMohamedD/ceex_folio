import { getLocale, getTranslations } from "next-intl/server";
import { sendGuidedPlain } from "@/features/contact/actions";
import {
  BUDGET_RANGES,
  DEADLINES,
  GUIDED_STEPS,
  HONEYPOT,
  LIMITS,
  OFFERED_TYPES,
} from "@/features/contact/fields";
import { SITE } from "@/lib/site";

/**
 * Le même parcours sans JavaScript : neuf questions sur une seule page, puis l'envoi. Le
 * serveur valide et répond par la page de remerciement.
 */
export async function PlainPath() {
  const t = await getTranslations("contact");
  const locale = await getLocale();
  const choices = {
    projectType: OFFERED_TYPES.map((value) => [value, t(`options.projectType.${value}`)]),
    budgetRange: BUDGET_RANGES.map((value) => [value, t(`options.budgetRange.${value}`)]),
    deadline: DEADLINES.map((value) => [value, t(`options.deadline.${value}`)]),
  };

  return (
    <noscript>
      <style>{`.arene{display:none}`}</style>
      <form action={sendGuidedPlain} className="simple">
        <h1>{t("guided.title")}</h1>
        <p>{t("guided.noscript")}</p>
        <input type="hidden" name="locale" value={locale} />
        {GUIDED_STEPS.map((step) => (
          <fieldset key={step.id}>
            <legend>{t(`guided.steps.${step.id}.question`)}</legend>
            {step.fields
              .filter((field) => field !== "problem" && field !== "via")
              .map((field) =>
                field in choices ? (
                  choices[field as keyof typeof choices].map(([value, label]) => (
                    <label key={value} className="simple-c">
                      <input type="radio" name={field} value={value} />
                      {label}
                    </label>
                  ))
                ) : (
                  <label key={field}>
                    {step.id === "contact" ? (
                      t(`fields.${field as "name"}`)
                    ) : (
                      <span>{t(`guided.steps.${step.id}.hint`)}</span>
                    )}
                    {step.id === "contact" ? (
                      <input name={field} maxLength={LIMITS[field as keyof typeof LIMITS]} />
                    ) : (
                      <textarea
                        name={field}
                        rows={3}
                        maxLength={LIMITS[field as keyof typeof LIMITS]}
                      />
                    )}
                  </label>
                ),
              )}
          </fieldset>
        ))}
        <p className="simple-n">{t("privacy", { email: SITE.email })}</p>
        <input type="hidden" name={HONEYPOT} value="" />
        <button type="submit" className="btn or">
          {t("guided.submit")}
        </button>
      </form>
    </noscript>
  );
}
