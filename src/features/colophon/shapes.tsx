import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { Icon } from "@/components/game/icon";
import { craftThumb } from "@/components/game/images";
import { Picture } from "@/components/game/picture";
import { tornOctagon } from "@/lib/game/torn-paper";

/** Les quatre découpes dont tout le reste est fait. */
export async function Shapes() {
  const t = await getTranslations("colophon.shapes");
  const demos = {
    cut: <span className="fo-c" />,
    octagon: (
      <span className="fo-o">
        <Icon name="swords" />
      </span>
    ),
    paper: (
      <span className="papier fo-p" style={{ "--m": tornOctagon(12) } as CSSProperties}>
        <Picture src={craftThumb("full")} alt="" size={320} />
      </span>
    ),
    tab: (
      <span className="fo-t t-ocre">
        <span className="ong">
          <Icon name="folders" />
          <b>CEEXFolio</b>
        </span>
        <i />
      </span>
    ),
  };

  return (
    <ul className="formes">
      {(["cut", "octagon", "paper", "tab"] as const).map((key) => (
        <li key={key}>
          <span className="fo" aria-hidden>
            {demos[key]}
          </span>
          <b>{t(`${key}.name`)}</b>
          <span>{t(`${key}.text`)}</span>
        </li>
      ))}
    </ul>
  );
}
