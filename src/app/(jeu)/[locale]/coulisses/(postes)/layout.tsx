import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Suspense } from "react";
import { HelpPanel } from "@/components/coulisses/help-panel";
import { HudNav } from "@/components/coulisses/hud-nav";
import { Icon } from "@/components/coulisses/icon";
import { Keys } from "@/components/coulisses/keys";
import type { PostKey } from "@/components/coulisses/nav";
import { Sea } from "@/components/coulisses/sea";
import { Shield } from "@/components/coulisses/shield";
import { SoundButton } from "@/components/coulisses/sound-button";
import { Toaster } from "@/components/coulisses/toaster";
import { signOut } from "@/features/auth/actions";
import { Embers } from "@/features/compass-game/embers";
import { getHud } from "@/features/dashboard/queries";

async function navNames(): Promise<{ label: string; names: Record<PostKey, string> }> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.nav" });
  return {
    label: t("label"),
    names: {
      dashboard: t("dashboard"),
      requests: t("requests"),
      cheikh: t("cheikh"),
      notebooks: t("notebooks"),
      compass: t("compass"),
    },
  };
}

/** Les postes, avec ce qui attend dans chacun. */
async function Posts() {
  const [{ requests, late }, nav] = await Promise.all([getHud(), navNames()]);
  return <HudNav {...nav} badges={{ requests, notebooks: late }} />;
}

/** Le niveau du héros : il se gagne dans La Boussole, il se voit partout. */
async function Rank() {
  const [{ level }, t] = await Promise.all([
    getHud(),
    getTranslations({ locale: "fr", namespace: "coulisses.hud" }),
  ]);
  const number = new Intl.NumberFormat("fr-FR");
  return (
    <Link className="rang" href="/coulisses/boussole">
      <span className="sr-only">{t("rank")} </span>
      <Shield level={level.level} />
      <span className="xp">
        <span className="barre" aria-hidden="true">
          <i style={{ width: `${level.ratio * 100}%` }} />
        </span>
        <small>
          <em>{number.format(level.xp)}</em> / {number.format(level.next)} XP
          <span> · {level.rank}</span>
        </small>
      </span>
    </Link>
  );
}

/** Les deux règles du HUD : le niveau en cours à gauche, la feuille de route à droite. */
async function Gauges() {
  const [{ level, roadmap }, t] = await Promise.all([
    getHud(),
    getTranslations({ locale: "fr", namespace: "coulisses.hud" }),
  ]);
  const percent = Math.round(level.ratio * 100);
  return (
    <>
      <div className="regle g" style={{ "--v": percent } as React.CSSProperties}>
        <i />
        <span>{t("level", { value: String(percent) })}</span>
      </div>
      <div className="regle d" style={{ "--v": roadmap } as React.CSSProperties}>
        <i />
        <span>{t("route", { value: String(roadmap) })}</span>
      </div>
    </>
  );
}

async function Owner() {
  return (await getHud()).owner;
}

/** L'interface commune des postes : la mer, l'en-tête, l'habillage et la barre de commandes. */
export default async function PostsLayout({ children }: { children: React.ReactNode }) {
  const [t, nav] = await Promise.all([
    getTranslations({ locale: "fr", namespace: "coulisses" }),
    navNames(),
  ]);
  return (
    <>
      <Sea page="journal" />
      <Embers />
      <header className="menu">
        <Link className="marque" href="/coulisses">
          {t("hud.brand")}
          <sup>®</sup>
        </Link>
        <Suspense fallback={<HudNav {...nav} />}>
          <Posts />
        </Suspense>
        <div className="menu-d2">
          <form action={signOut} className="sortie">
            <button className="son" type="submit" aria-label={t("nav.signOut")}>
              <Icon name="logout" />
            </button>
          </form>
          <SoundButton label={t("hud.sound")} />
          <Suspense fallback={<span className="rang" />}>
            <Rank />
          </Suspense>
        </div>
      </header>
      {children}
      <div className="hudx" data-vue="journal" aria-hidden="true">
        <b className="hx a" />
        <b className="hx b" />
        <b className="hx c" />
        <b className="hx d" />
        <Suspense>
          <Gauges />
        </Suspense>
      </div>
      <Keys
        owner={
          <Suspense>
            <Owner />
          </Suspense>
        }
        copy={{
          move: t("keys.move"),
          open: t("keys.open"),
          pages: t("keys.pages"),
          fields: t("keys.fields"),
          save: t("keys.save"),
          close: t("keys.close"),
        }}
        help={<HelpPanel />}
      />
      <Toaster />
    </>
  );
}
