import { getTranslations } from "next-intl/server";
import { Panel } from "./panel";

const COLUMNS = [
  { key: "move", rows: ["open", "back", "posts"] },
  { key: "sheet", rows: ["main", "edit", "add", "search"] },
  { key: "form", rows: ["next", "choose", "save", "close"] },
] as const;
const KEYS: Record<(typeof COLUMNS)[number]["rows"][number], string[]> = {
  open: ["Entrée"],
  back: ["Échap"],
  posts: ["1", "2", "3", "4", "5"],
  main: ["A"],
  edit: ["M"],
  add: ["N"],
  search: ["/"],
  next: ["Tab"],
  choose: ["←", "→"],
  save: ["Ctrl", "Entrée"],
  close: ["Échap"],
};

/** Toutes les touches des Coulisses, comme le panneau d'aide de La Boussole. Touche « ? ». */
export async function HelpPanel() {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.keys" });
  return (
    <Panel
      id="dlg-aide"
      trigger={
        <>
          <kbd>?</kbd>
          {t("help.trigger")}
        </>
      }
      triggerClass="cmd-b"
      shortcut="?"
      eyebrow={t("help.eyebrow")}
      title={t("help.title")}
      closeLabel={t("closeLabel")}
    >
      <div className="aide-c aide">
        {COLUMNS.map((column) => (
          <section key={column.key} className={column.key === "move" ? "aide-m" : undefined}>
            {column.key === "move" ? (
              <div className="croix" aria-hidden="true">
                <kbd>↑</kbd>
                <kbd>←</kbd>
                <kbd>↓</kbd>
                <kbd>→</kbd>
              </div>
            ) : null}
            <h3>{t(`help.${column.key}`)}</h3>
            {column.key === "move" ? <p>{t("help.moveText")}</p> : null}
            <ul>
              {column.rows.map((row) => (
                <li key={row}>
                  <span className="kk">
                    {KEYS[row].map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </span>
                  {t(`help.rows.${row}`)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Panel>
  );
}
