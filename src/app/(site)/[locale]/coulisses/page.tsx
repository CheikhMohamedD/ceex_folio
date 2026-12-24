import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buttonClasses } from "@/components/ui/button-classes";
import { Progress } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/sheet";
import { CoulissesShell } from "@/components/coulisses/shell";
import { signOut } from "@/features/auth/actions";
import { getDashboard } from "@/features/dashboard/queries";
import { Link } from "@/i18n/link";
import { projectScore } from "@/lib/compass/compass";

/** Lit la session et la base à chaque requête : la page attend le serveur. */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.dashboard.meta" });
  return { title: t("title") };
}

/** Tableau de bord : le rituel du vendredi sur un seul écran. */
export default async function DashboardPage() {
  const { owner, progress, counts, received, active, quests } = await getDashboard();
  const t = await getTranslations("coulisses");

  const cards = [
    {
      key: "roadmap",
      label: t("dashboard.roadmap.label"),
      value: t("dashboard.roadmap.value", {
        done: String(progress.done),
        total: String(progress.total),
      }),
      detail: (
        <Progress
          current={progress.done}
          total={Math.max(progress.total, 1)}
          label={t("cheikh.roadmap.progress", {
            done: String(progress.done),
            total: String(progress.total),
          })}
        />
      ),
      href: "/coulisses/cheikh-2-0#roadmap",
      link: t("dashboard.roadmap.link"),
    },
    {
      key: "requests",
      label: t("dashboard.requests.label"),
      value: t("dashboard.requests.value", { count: counts.NEW }),
      detail: <p className="text-ink-soft">{t("dashboard.requests.total", { count: received })}</p>,
      href: counts.NEW > 0 ? "/coulisses/demandes?statut=NEW" : "/coulisses/demandes",
      link: t("dashboard.requests.link"),
    },
    {
      key: "active",
      label: t("dashboard.active.label"),
      value: active ? active.title : t("dashboard.active.none"),
      detail: (
        <p className="text-ink-soft">
          {active
            ? t("dashboard.active.step", {
                status: t(`compass.projects.statuses.${active.status}`),
                score: projectScore(active).toLocaleString("fr-FR"),
              })
            : t("dashboard.active.noneHint")}
        </p>
      ),
      href: "/coulisses/boussole/reves#projets",
      link: t("dashboard.active.link"),
    },
  ];

  return (
    <CoulissesShell
      current="dashboard"
      ownerName={owner.name}
      signOut={signOut}
      title={t("dashboard.title")}
      lead={t("dashboard.lead")}
    >
      <section
        aria-labelledby="partie"
        className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 bg-sheet p-6 [--ch:22px] cut lg:p-8"
      >
        <div className="flex flex-col gap-2">
          <h2 id="partie" className="font-display text-section">
            {t("dashboard.game.title")}
          </h2>
          <p className="max-w-[52ch] text-ink-soft">
            {quests.total > 0
              ? t("dashboard.game.progress", {
                  done: String(quests.done),
                  total: String(quests.total),
                })
              : t("dashboard.game.empty")}
          </p>
        </div>
        <Link
          href="/coulisses/boussole"
          className={buttonClasses("primary", "w-full text-lg sm:w-auto")}
        >
          {quests.total > 0 ? t("dashboard.game.resume") : t("dashboard.game.start")}
          <ArrowRight size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </Link>
      </section>
      <ul className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <li key={card.key}>
            <Sheet as="article" className="flex h-full flex-col gap-4 p-5">
              <h2 className="meta text-ink-soft">{card.label}</h2>
              <p className="font-display text-card wrap-break-word">{card.value}</p>
              {card.detail}
              <Link
                href={card.href}
                className="mt-auto inline-flex min-h-11 items-center gap-2 font-semibold text-stamp-strong"
              >
                {card.link}
                <ArrowRight size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              </Link>
            </Sheet>
          </li>
        ))}
      </ul>
      <aside className="flex flex-col gap-2 border-stamp-strong bg-sheet p-5 cut">
        <h2 className="text-[1.0625rem] font-semibold text-stamp-strong">
          {t("dashboard.ritual.title")}
        </h2>
        <p className="max-w-[72ch]">{t("dashboard.ritual.text")}</p>
      </aside>
    </CoulissesShell>
  );
}
