import { getTranslations } from "next-intl/server";
import { formatRatio } from "@/lib/design/contrast";
import { BASE_TOKENS, contrastAudit, CONTRAST_REFERENCE, ratio, TOKENS } from "@/lib/design/tokens";
import { Gauge } from "./gauge";

/** Les couleurs, chacune coupée en deux : le jour et la nuit. */
export async function Palette() {
  const t = await getTranslations("colophon.palette");
  const audit = contrastAudit();

  return (
    <>
      <ul className="nuancier">
        {BASE_TOKENS.map((name) => {
          const { light, dark } = TOKENS[name];
          const reference = CONTRAST_REFERENCE[name];
          return (
            <li key={name}>
              <span className="nu" aria-hidden>
                <i style={{ background: light }} />
                <i style={{ background: dark }} />
              </span>
              <b>{t(`names.${name}`)}</b>
              <span>{t(`usage.${name}`)}</span>
              <dl>
                <div>
                  <dt>{t("day")}</dt>
                  <dd>{light.toUpperCase()}</dd>
                  <dd>{reference ? formatRatio(ratio(name, reference, "light")) : null}</dd>
                </div>
                <div>
                  <dt>{t("night")}</dt>
                  <dd>{dark.toUpperCase()}</dd>
                  <dd>{reference ? formatRatio(ratio(name, reference, "dark")) : null}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
      <div className="bilan">
        <p>
          <b>{t("audit", { passing: audit.passing, total: audit.total })}</b>
          {t("auditText")}
        </p>
        <Gauge value={audit.passing / audit.total} />
      </div>
    </>
  );
}
