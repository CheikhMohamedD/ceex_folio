import { getTranslations } from "next-intl/server";

/** Les trois polices, chacune dans son rôle. */
export async function Typography() {
  const t = await getTranslations("colophon.typography");

  return (
    <>
      <ul className="polices">
        <li>
          <p className="po-a">{t("anton.sample")}</p>
          <b>Anton</b>
          <span>{t("anton.role")}</span>
        </li>
        <li>
          <p className="po-b">{t("archivo.sample")}</p>
          <b>Archivo</b>
          <span>{t("archivo.role")}</span>
        </li>
        <li>
          <p className="po-c">
            {["1", "2", "3", "J", "S"].map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
          </p>
          <b>IBM Plex Mono</b>
          <span>{t("plex.role")}</span>
        </li>
      </ul>
      <p className="int-n">{t("credits")}</p>
    </>
  );
}
