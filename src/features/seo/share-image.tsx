import { ImageResponse } from "next/og";
import type { Category } from "@/lib/design/categories";
import { loadShareAssets } from "@/server/share-assets";

export const SHARE_SIZE = { width: 1200, height: 630 };

/** Couleurs de nuit (Satori ne lit pas les variables CSS du site). */
const COLORS = {
  ground: "#14223a",
  panel: "#1d2f4d",
  text: "#f6ebd6",
  soft: "#c3cad8",
  ink: "#1a1206",
  gold: "#eab04c",
  web: "#8fb8ea",
  mobile: "#7fd0b0",
  design: "#dba4d2",
  motion: "#eab04c",
} as const;

const TAB_HEIGHT = 58;

type ShareImageProps = {
  /** Texte de l'onglet : le site et la rubrique. */
  masthead: string;
  title: string;
  summary: string;
  footer: string;
  category?: Category;
};

/** Image de partage : un dossier du classeur, Cheikh devant. */
export async function shareImage({ masthead, title, summary, footer, category }: ShareImageProps) {
  const accent = category ? COLORS[category] : COLORS.gold;
  const { fonts, hero } = await loadShareAssets();
  const tab = Math.round(110 + masthead.length * 14.2);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: COLORS.ground,
        padding: "44px 48px 48px",
        fontFamily: "Archivo",
        color: COLORS.text,
      }}
    >
      <div
        style={{
          display: "flex",
          alignSelf: "flex-start",
          background: accent,
          color: COLORS.ink,
          fontSize: 27,
          alignItems: "center",
          width: tab,
          height: TAB_HEIGHT,
          paddingLeft: 34,
          // En pixels seulement : Satori calcule mal les pourcentages et calc().
          clipPath: `polygon(20px 0px, ${tab - 34}px 0px, ${tab}px ${TAB_HEIGHT}px, 0px ${TAB_HEIGHT}px, 0px 20px)`,
        }}
      >
        {masthead}
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          position: "relative",
          background: COLORS.panel,
          borderTop: `10px solid ${accent}`,
          padding: "34px 48px 34px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 690,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                display: "flex",
                fontFamily: "Anton",
                fontSize: title.length > 30 ? 68 : title.length > 16 ? 84 : 108,
                lineHeight: 1.08,
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: COLORS.soft }}>
              {summary}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: accent }}>{footer}</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- dessinée par Satori */}
        <img
          src={hero}
          alt=""
          height={430}
          style={{ position: "absolute", right: 26, bottom: 14 }}
        />
      </div>
    </div>,
    { ...SHARE_SIZE, fonts },
  );
}
