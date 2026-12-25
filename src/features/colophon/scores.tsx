import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/game/icon";
import { contrastAudit } from "@/lib/design/tokens";
import { JS_BUDGET, LIGHTHOUSE, LIGHTHOUSE_CATEGORIES } from "@/lib/quality";
import { securityHeaders, type SecurityHeaderName } from "@/lib/security/headers";
import { Gauge } from "./gauge";

/** Rôle de chaque en-tête, clé de message par nom d'en-tête. */
const HEADER_ROLE: Record<
  SecurityHeaderName,
  "csp" | "frame" | "sniff" | "referrer" | "permissions" | "coop" | "hsts"
> = {
  "Content-Security-Policy": "csp",
  "X-Frame-Options": "frame",
  "X-Content-Type-Options": "sniff",
  "Referrer-Policy": "referrer",
  "Permissions-Policy": "permissions",
  "Cross-Origin-Opener-Policy": "coop",
  "Strict-Transport-Security": "hsts",
};

/** Le nom des pages mesurées par lighthouserc.json. */
const PAGE = {
  "/": "home",
  "/metiers/full-stack": "craft",
  "/projets/seetkofii": "folder",
  "/contact": "contact",
  "/colophon": "colophon",
} as const;

/** Les scores : ce que chaque version du site doit prouver avant de sortir. */
export async function Scores() {
  const t = await getTranslations("colophon.scores");
  const format = await getFormatter();
  const audit = contrastAudit();
  const day = (iso: string) => format.dateTime(new Date(`${iso}T12:00:00Z`), { dateStyle: "long" });
  const percent = (score: number) => Math.round(score * 100);
  const headers = securityHeaders({
    isDev: false,
    turnstile: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
  });
  const facts = [
    {
      value:
        JS_BUDGET.gzipBytes === null
          ? t("pending")
          : `${format.number(JS_BUDGET.gzipBytes / 1024, { maximumFractionDigits: 0 })} Ko`,
      label: t("facts.script", { percent: percent(JS_BUDGET.tolerance) }),
    },
    { value: `${audit.passing} / ${audit.total}`, label: t("facts.contrast") },
    { value: "360 px", label: t("facts.width") },
  ];

  return (
    <>
      <h3>{t("lighthouse.title")}</h3>
      <ul className="scores">
        {Object.entries(LIGHTHOUSE.pages).map(([path, scores]) => (
          <li key={path}>
            <b>{path in PAGE ? t(`pages.${PAGE[path as keyof typeof PAGE]}`) : path}</b>
            <Gauge value={scores.performance} />
            <dl>
              {LIGHTHOUSE_CATEGORIES.map((category) => (
                <div key={category}>
                  <dt>{t(`lighthouse.categories.${category}`)}</dt>
                  <dd>{percent(scores[category])}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <p className="int-n">
        {LIGHTHOUSE.measuredAt
          ? t("lighthouse.measured", { runs: LIGHTHOUSE.runs, date: day(LIGHTHOUSE.measuredAt) })
          : t("pending")}
      </p>

      <ul className="chiffres">
        {facts.map((fact) => (
          <li key={fact.label}>
            <b>{fact.value}</b>
            {fact.label}
          </li>
        ))}
      </ul>

      <h3>{t("ci.title")}</h3>
      <ul className="recu">
        {(["lint", "unit", "e2e", "performance", "security"] as const).map((key) => (
          <li key={key}>
            <Icon name="check" />
            {t(`ci.${key}`)}
          </li>
        ))}
      </ul>

      <h3>{t("headers.title")}</h3>
      <div className="gardes">
        {headers.map((header) => (
          <details key={header.key}>
            <summary data-n>
              <Icon name="chevron-right" />
              <span>
                <b>{header.key}</b>
                {t(`headers.roles.${HEADER_ROLE[header.key]}`)}
              </span>
            </summary>
            <code>{header.value}</code>
          </details>
        ))}
      </div>
    </>
  );
}
