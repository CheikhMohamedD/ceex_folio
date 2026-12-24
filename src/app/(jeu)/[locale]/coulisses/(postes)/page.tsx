import { clsx } from "clsx";
import type { Metadata, Route } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, type CoulissesIcon } from "@/components/coulisses/icon";
import { Shield } from "@/components/coulisses/shield";
import { signOut } from "@/features/auth/actions";
import { getDashboard } from "@/features/dashboard/queries";
import { nextTasks, roadmapProgress, ROADMAP_WEEKS } from "@/lib/cheikh/roadmap";
import { RANKS } from "@/lib/compass-game/progress";
import { parseYmd, shortDate, ymd } from "@/lib/compass/dates";
import { filterTasks, isLate } from "@/lib/compass/tasks";

/** Lit la session et la base à chaque requête : la page attend le serveur. */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.dashboard.meta" });
  return { title: t("title") };
}

const NUMBER = new Intl.NumberFormat("fr-FR");
const ROWS = 5;

/**
 * Où chaque semaine passe sur la montagne, du pied au sommet, en pourcentage de la scène :
 * la même route que celle des boss dans La Boussole.
 */
const TRAIL: ReadonlyArray<readonly [from: [number, number], to: [number, number]]> = [
  [
    [7, 82],
    [44, 77],
  ],
  [
    [57, 76],
    [93, 71],
  ],
  [
    [85, 51],
    [15, 41],
  ],
  [
    [27, 24],
    [57, 11],
  ],
];

type Row = {
  key: string;
  href: string;
  icon: CoulissesIcon;
  title: string;
  late?: string;
  note: string;
  action: string;
};

/** Le tableau de bord : le volet « Possibles » de La Boussole, pour tout ce qui l'entoure. */
export default async function DashboardPage() {
  const { game, counts, received, tasks, roadmap, active, requests } = await getDashboard();
  const t = await getTranslations("coulisses");
  const { level, next } = game;
  const today = ymd();
  const progress = roadmapProgress(roadmap);
  const step = nextTasks(roadmap, 1)[0];

  const rows: Row[] = [
    ...requests.map((request) => ({
      key: request.id,
      href: `/coulisses/demandes?voir=${request.id}`,
      icon: "mail" as const,
      title: request.name,
      note: t("dashboard.todo.request"),
      action: t("dashboard.todo.answer"),
    })),
    ...filterTasks(tasks, "open", today)
      .filter((task) => task.due)
      .map((task) => {
        const date = task.due ? parseYmd(task.due) : null;
        const label = date ? shortDate(date) : "";
        return {
          key: task.id,
          href: `/coulisses/boussole/taches?voir=${task.id}`,
          icon: "list-check" as const,
          title: task.title,
          late: isLate(task, today) ? t("dashboard.todo.late", { date: label }) : undefined,
          note: isLate(task, today)
            ? (task.project ?? t("dashboard.todo.task"))
            : t("dashboard.todo.due", { date: label }),
          action: t("dashboard.todo.open"),
        };
      }),
    ...(step
      ? [
          {
            key: step.id,
            href: `/coulisses/cheikh-2-0?voir=${step.id}`,
            icon: "route" as const,
            title: step.label,
            note: t(`cheikh.roadmap.weeks.${String(step.week) as "1"}.label`),
            action: t("dashboard.todo.open"),
          },
        ]
      : []),
  ].slice(0, ROWS);

  const ritual: ReadonlyArray<{
    key: string;
    icon: CoulissesIcon;
    tone: "" | "dispo" | "fait" | "boss";
    href: string;
    title: string;
    text: string;
  }> = [
    {
      key: "active",
      icon: "target",
      tone: active ? "boss" : "",
      href: "/coulisses/boussole/projets",
      title: t("dashboard.active.label"),
      text: active ? active.title : t("dashboard.active.noneHint"),
    },
    {
      key: "roadmap",
      icon: "route",
      tone: progress.done === progress.total && progress.total ? "fait" : "",
      href: "/coulisses/cheikh-2-0",
      title: t("dashboard.roadmap.label"),
      text: t("dashboard.roadmap.value", {
        done: String(progress.done),
        total: String(progress.total),
      }),
    },
    {
      key: "requests",
      icon: "mail",
      tone: counts.NEW ? "dispo" : "",
      href: counts.NEW ? "/coulisses/demandes?statut=NEW" : "/coulisses/demandes",
      title: t("dashboard.requests.label"),
      text: counts.NEW
        ? t("dashboard.requests.value", { count: counts.NEW })
        : t("dashboard.requests.total", { count: received }),
    },
    {
      key: "game",
      icon: "compass",
      tone: "fait",
      href: "/coulisses/boussole",
      title: t("dashboard.game.title"),
      text: game.total
        ? t("dashboard.game.progress", { done: String(game.done), total: String(game.total) })
        : t("dashboard.game.empty"),
    },
  ];

  const lastRank = Math.max(RANKS[RANKS.length - 1]!.level, level.level + 1);
  const along = (value: number) => `${(((value - 1) / (lastRank - 1)) * 100).toFixed(2)}%`;
  const nextStep = step ? step.id : null;

  return (
    <main className="monde qg" id="contenu">
      <h1 className="sr-only">{t("dashboard.title")}</h1>
      <header className="hudc pan">
        <dl className="st">
          {(
            [
              ["xp", NUMBER.format(level.xp)],
              ["quests", String(game.quests)],
              ["bosses", String(game.bosses)],
              ["available", String(game.available)],
            ] as const
          ).map(([key, value]) => (
            <div key={key}>
              <dt>{t(`dashboard.stats.${key}`)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt">
          <span className="mq dispo" aria-hidden="true">
            <Icon name="compass" />
          </span>
          <div className="mt-t">
            <span>{t("dashboard.game.title")}</span>
            <b>{next ? next.title : t("dashboard.game.emptyShort")}</b>
            <small>
              {next ? t("dashboard.game.next", { xp: String(next.xp) }) : t("dashboard.game.empty")}
            </small>
          </div>
          <div className="mt-a">
            <Link
              className="acq"
              href="/coulisses/boussole"
              data-key="a"
              data-hint={t("dashboard.game.play")}
              data-sound="page"
            >
              {t("dashboard.game.play")}
            </Link>
          </div>
        </div>
      </header>

      <div className="poss">
        <section className="pan lire" aria-labelledby="t-rituel">
          <h2 id="t-rituel">{t("dashboard.ritual.title")}</h2>
          <div className="lire-c">
            <ul>
              {ritual.map((item) => (
                <li key={item.key}>
                  <span className={clsx("mq", item.tone)}>
                    <Icon name={item.icon} />
                  </span>
                  <div>
                    <Link href={item.href as Route}>
                      <b>{item.title}</b>
                    </Link>
                    {item.text}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p>{t("dashboard.ritual.text")}</p>
          <form action={signOut} className="sortie-m">
            <button className="btn large" type="submit">
              <Icon name="logout" />
              {t("nav.signOut")}
            </button>
          </form>
        </section>

        <section className="bx b-faire sur-papier" aria-labelledby="t-faire">
          <div className="haut">
            <h2 id="t-faire">{t("dashboard.todo.title")}</h2>
            <Link className="btn" href="/coulisses/boussole/taches">
              {t("dashboard.todo.all")}
            </Link>
          </div>
          {rows.length > 0 ? (
            <ul>
              {rows.map((row) => (
                <li key={row.key}>
                  <span className="mq" aria-hidden="true">
                    <Icon name={row.icon} />
                  </span>
                  <div>
                    <Link className="t" href={row.href as Route}>
                      {row.title}
                    </Link>
                    <small>
                      {row.late ? (
                        <>
                          <em>{row.late}</em>,{" "}
                        </>
                      ) : null}
                      {row.note}
                    </small>
                  </div>
                  <Link
                    className="acq"
                    href={row.href as Route}
                    aria-label={`${row.action} : ${row.title}`}
                  >
                    {row.action}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("dashboard.todo.empty")}</p>
          )}
        </section>

        <section className="pan route" aria-labelledby="t-route">
          <div className="haut">
            <h2 id="t-route">{t("dashboard.route.title")}</h2>
            <span className="mono">
              {t("dashboard.route.done", {
                done: String(progress.done),
                total: String(progress.total),
              })}
            </span>
          </div>
          <p className="bm-lu">
            {step ? (
              <>
                <b>{step.label}</b> {t("dashboard.route.next")}
              </>
            ) : (
              <b>{t("dashboard.route.finished")}</b>
            )}
          </p>
          <div className="mont">
            <Mountain />
            {Array.from({ length: ROADMAP_WEEKS }, (_, week) => {
              const list = roadmap.filter((task) => task.week === week + 1);
              const [from, to] = TRAIL[week]!;
              return list.map((task, index) => {
                const ratio = list.length > 1 ? index / (list.length - 1) : 0.5;
                const here = task.id === nextStep;
                return (
                  <Link
                    key={task.id}
                    href={`/coulisses/cheikh-2-0?voir=${task.id}` as Route}
                    className={clsx("bm", task.done ? "fait" : here ? "vise" : "verrou")}
                    style={
                      {
                        left: `${(from[0] + (to[0] - from[0]) * ratio).toFixed(1)}%`,
                        top: `${(from[1] + (to[1] - from[1]) * ratio).toFixed(1)}%`,
                        "--f": task.done ? 1 : 0,
                        "--k": week * 3 + index,
                      } as CSSProperties
                    }
                    aria-label={t(task.done ? "dashboard.route.stepDone" : "dashboard.route.step", {
                      title: task.label,
                    })}
                  >
                    <Icon name={task.done ? "check" : here ? "target" : "circle-dot"} />
                  </Link>
                );
              });
            })}
            <span className="mh ct">
              {t("dashboard.route.weeks12")}
              <small>{count(progress.weeks[0], progress.weeks[1])}</small>
            </span>
            <span className="mh mt">
              {t("dashboard.route.week3")}
              <small>{count(progress.weeks[2])}</small>
            </span>
            <span className="mh lt">
              {t("dashboard.route.week4")}
              <small>{count(progress.weeks[3])}</small>
            </span>
          </div>
        </section>

        <section className="pan nv" aria-label={t("dashboard.level.label")}>
          <Shield level={level.level} size={50} />
          <div className="nv-t">
            <b>{level.rank}</b>
            <small>
              {t("dashboard.level.left", {
                level: String(level.level),
                xp: NUMBER.format(level.next - level.xp),
                next: String(level.level + 1),
              })}
            </small>
          </div>
          <div
            className="nv-p"
            role="img"
            aria-label={t("dashboard.level.of", {
              level: String(level.level),
              total: String(lastRank),
            })}
          >
            <i className="nv-f" style={{ width: along(level.level + level.ratio) }} />
            {RANKS.map((rank) => (
              <span
                key={rank.level}
                className={level.level >= rank.level ? "ok" : undefined}
                style={{ left: along(rank.level) }}
              >
                <i />
                {rank.name}
                <small>{t("dashboard.level.short", { level: String(rank.level) })}</small>
              </span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function count(...weeks: ReadonlyArray<{ done: number; total: number } | undefined>): string {
  const sum = (key: "done" | "total") => weeks.reduce((all, week) => all + (week?.[key] ?? 0), 0);
  return `${sum("done")}/${sum("total")}`;
}

/** La montagne de la route des boss, telle que La Boussole la dessine. */
function Mountain() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="m3" d="M12 100 27 56H33L42 30H47L53 9H61L69 30H73L82 56H86L98 100Z" />
      <path
        className="tr"
        d="M31 60H35L44 34H49L54 17H60L67 34H71L79 60M37 60 46 38H50L55 25H59L65 38H69L75 60"
      />
      <path
        className="m2"
        d="M0 100V62H5L11 48H22L25 42H47L50 48H62L65 42H80L86 54H92L96 62H100V100Z"
      />
      <path
        className="tr"
        d="M0 67H7L13 53H24L27 47H45L48 53H64L67 47H78L84 59H90L94 67H100M0 72H9L15 58H26L29 52H43L46 58H66L69 52H76L82 64H88L92 72H100"
      />
      <path className="m1" d="M0 100V84H8L12 77H30L33 82H52L57 73H74L77 77H86L90 69H100V100Z" />
      <path
        className="tr"
        d="M0 89H10L14 82H28L31 87H54L59 78H72L75 82H88L92 74H100M0 94H12L16 87H26L29 92H56L61 83H70L73 87H90L94 79H100"
      />
      <path
        className="ch"
        d="M7 82 93 71 85 51 15 41 27 24 57 11"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
