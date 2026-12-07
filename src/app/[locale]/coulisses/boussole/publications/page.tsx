import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/coulisses/action-form";
import { DeleteForm, LINK_BUTTON } from "@/components/coulisses/delete-form";
import { FilterLinks } from "@/components/coulisses/filter-links";
import { formMessages } from "@/components/coulisses/form-messages";
import { CoulissesShell } from "@/components/coulisses/shell";
import { StatTiles } from "@/components/coulisses/stat-tiles";
import { signOut } from "@/features/auth/actions";
import { CompassTabs } from "@/features/compass/compass-tabs";
import { EntrySection } from "@/features/compass/entry-section";
import { removePost, savePost } from "@/features/compass/post-actions";
import { PostForm, type PostFormCopy, type PostFormValues } from "@/features/compass/post-form";
import { QuickIdeaFields } from "@/features/compass/quick-idea-fields";
import { getCompassPosts } from "@/features/compass/queries";
import { parseYmd, shortDate, ymd } from "@/lib/compass/dates";
import {
  calendarWeeks,
  ideas,
  PILLARS,
  POST_LANGS,
  POST_STATUSES,
  POST_VIEWS,
  postsOfWeek,
  postStats,
  postViewFrom,
  publishedPosts,
} from "@/lib/compass/posts";
import { cn } from "@/lib/cn";
import type { PostRecord } from "@/features/compass/queries";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.pages.posts" });
  return { title: t("meta") };
}

const SHEET = "rounded-sheet border-[1.5px] border-ink bg-sheet";
const NUMBER = new Intl.NumberFormat("fr-FR");
const VIEW_PARAMS = { calendar: "", ideas: "?vue=idees", published: "?vue=publies" } as const;
const VIEW_FROM_PARAM: Record<string, string> = { idees: "ideas", publies: "published" };

/** Le calendrier éditorial LinkedIn : un post par semaine, le mercredi. */
export default async function PostsPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/publications">) {
  const { owner, posts, rules } = await getCompassPosts();
  const [t, tPage, tForm] = await Promise.all([
    getTranslations("coulisses.compass.posts"),
    getTranslations("coulisses.compass.pages.posts"),
    getTranslations("coulisses.form"),
  ]);
  const messages = await formMessages(tForm("saved"));
  const today = ymd();
  const param = (await searchParams).vue;
  const view = postViewFrom(typeof param === "string" ? VIEW_FROM_PARAM[param] : undefined);
  const stats = postStats(posts, today);

  const copy: PostFormCopy = {
    title: t("form.title"),
    pillar: t("form.pillar"),
    lang: t("form.lang"),
    status: t("form.status"),
    date: t("form.date"),
    dateHint: t("form.dateHint"),
    body: t("form.body"),
    bodyHint: t("form.bodyHint"),
    count: t("form.count", { count: "{count}" }),
    preview: t("form.preview"),
    previewEmpty: t("form.previewEmpty"),
    more: t("form.more"),
    results: t("form.results"),
    impressions: t("form.impressions"),
    reactions: t("form.reactions"),
    comments: t("form.comments"),
    followers: t("form.followers"),
    copy: t("form.copy"),
    copied: t("form.copied"),
    copyFailed: t("form.copyFailed"),
    optional: tForm("optional"),
    pillars: PILLARS.map((value) => ({ value, label: t(`pillars.${value}`) })),
    langs: POST_LANGS.map((value) => ({ value, label: t(`langs.${value}`) })),
    statuses: POST_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
  };

  const editor = (values: PostFormValues, summary: string, submit: string) => (
    <details className="min-w-0">
      <summary className={LINK_BUTTON}>{summary}</summary>
      <div className="pt-3">
        <PostForm copy={copy} submit={submit} messages={messages} values={values} />
      </div>
    </details>
  );

  function postCard(post: PostRecord) {
    const date = post.date ? parseYmd(post.date) : null;
    const measured =
      post.status === "PUBLISHED" && (post.impressions || post.reactions || post.comments);
    return (
      <li key={post.id} className={`${SHEET} flex flex-col gap-2 px-4 py-3`}>
        <h3 className="font-semibold wrap-break-word">{post.title || t("untitled")}</h3>
        <ul className="flex flex-wrap gap-2">
          <li className="pill">{t(`pillars.${post.pillar}`)}</li>
          <li className={cn("pill", post.status === "PUBLISHED" && "bg-ink text-on-fill")}>
            {t(`statuses.${post.status}`)}
          </li>
          {post.lang === "EN" ? <li className="pill">EN</li> : null}
          {date && view !== "calendar" ? <li className="pill">{shortDate(date)}</li> : null}
          {measured ? (
            <li className="pill">
              {t("results", {
                impressions: NUMBER.format(post.impressions ?? 0),
                reactions: String(post.reactions ?? 0),
                comments: String(post.comments ?? 0),
              })}
            </li>
          ) : null}
        </ul>
        <div className="flex flex-wrap items-start gap-x-6">
          {editor(post, t("edit"), t("form.save"))}
          <DeleteForm
            id={post.id}
            label={t("delete")}
            confirm={tForm("deleteConfirm")}
            action={removePost}
          />
        </div>
      </li>
    );
  }

  function calendar() {
    return (
      <ol className={`${SHEET} flex flex-col divide-y divide-rule px-4`}>
        {calendarWeeks(today).flatMap((week) => {
          const list = postsOfWeek(posts, week.monday);
          if (week.offset === -1 && list.length === 0) return [];
          const monday = parseYmd(week.monday) ?? new Date();
          const wednesday = parseYmd(week.wednesday) ?? new Date();
          const label =
            week.offset === 0
              ? t("weeks.thisWeek")
              : week.offset === -1
                ? t("weeks.lastWeek")
                : t("weeks.weekOf", { date: shortDate(monday) });
          const pillar = t(`pillars.${week.suggestedPillar}`);
          return [
            <li
              key={week.monday}
              className="grid gap-2 py-3 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-4"
            >
              <p className="pt-1 meta text-ink-soft">
                <span className={cn("block text-ink", week.offset === 0 && "text-stamp-strong")}>
                  {label}
                </span>
                {t("weeks.wednesday", { date: shortDate(wednesday) })}
              </p>
              {list.length > 0 ? (
                <ul className="flex flex-col gap-2">{list.map(postCard)}</ul>
              ) : (
                <div className="rounded-sheet border-[1.5px] border-dashed border-ink-soft px-4">
                  {editor(
                    {
                      pillar: week.suggestedPillar,
                      lang: week.english ? "EN" : "FR",
                      status: "DRAFT",
                      date: week.wednesday,
                    },
                    week.english ? t("planEnglish", { pillar }) : t("plan", { pillar }),
                    t("form.submit"),
                  )}
                </div>
              )}
            </li>,
          ];
        })}
      </ol>
    );
  }

  function ideasView() {
    const list = ideas(posts);
    return (
      <>
        <ActionForm
          action={savePost}
          messages={messages}
          className={`${SHEET} flex flex-col gap-3 p-4`}
        >
          <QuickIdeaFields
            label={t("quick.label")}
            pillarLabel={t("quick.pillar")}
            pillars={copy.pillars}
          />
          <SubmitButton pendingLabel={messages.saving} className="self-start">
            {t("quick.submit")}
          </SubmitButton>
        </ActionForm>
        {list.length > 0 ? (
          <ul className="flex flex-col gap-2">{list.map(postCard)}</ul>
        ) : (
          <p className="text-ink-soft">{t("emptyIdeas")}</p>
        )}
      </>
    );
  }

  function publishedView() {
    const list = publishedPosts(posts);
    const chart = list.slice(0, 8).reverse();
    const max = Math.max(1, ...chart.map((post) => post.impressions ?? 0));
    return (
      <>
        {chart.some((post) => (post.impressions ?? 0) > 0) ? (
          <figure className={`${SHEET} flex flex-col gap-3 p-4`}>
            <figcaption className="meta text-ink-soft">{t("chart")}</figcaption>
            <ul className="flex h-24 items-end gap-1.5">
              {chart.map((post) => (
                <li
                  key={post.id}
                  className="min-w-0 flex-1 rounded-t-[2px] bg-ink"
                  style={{ height: `${Math.max(3, ((post.impressions ?? 0) / max) * 100)}%` }}
                >
                  <span className="sr-only">
                    {post.title} : {NUMBER.format(post.impressions ?? 0)}
                  </span>
                </li>
              ))}
            </ul>
          </figure>
        ) : null}
        {list.length > 0 ? (
          <ul className="flex flex-col gap-2">{list.map(postCard)}</ul>
        ) : (
          <p className="text-ink-soft">{t("emptyPublished")}</p>
        )}
      </>
    );
  }

  return (
    <CoulissesShell
      current="compass"
      ownerName={owner.name}
      signOut={signOut}
      title={tPage("title")}
      lead={tPage("lead")}
    >
      <CompassTabs current="posts" />
      <StatTiles
        label={t("stats.label")}
        items={[
          { key: "published", value: stats.published, label: t("stats.published") },
          { key: "streak", value: stats.streak, label: t("stats.streak") },
          { key: "month", value: stats.month, label: t("stats.month") },
          {
            key: "avg",
            value: stats.avgImpressions === null ? "—" : NUMBER.format(stats.avgImpressions),
            label: t("stats.avg"),
          },
        ]}
      />
      <details className={SHEET}>
        <summary className={`${LINK_BUTTON} px-4 sm:px-6`}>
          <Plus size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          {t("add")}
        </summary>
        <div className="border-t border-rule p-4 sm:p-6">
          <PostForm
            copy={copy}
            submit={t("form.submit")}
            messages={messages}
            values={{ pillar: "BUILD", lang: "FR", status: "IDEA", date: null }}
          />
        </div>
      </details>
      <section aria-labelledby="vue-publications" className="flex flex-col gap-4">
        <h2 id="vue-publications" className="sr-only">
          {t(`views.${view}`)}
        </h2>
        <FilterLinks
          label={t("views.label")}
          items={POST_VIEWS.map((key) => ({
            key,
            href: `/coulisses/boussole/publications${VIEW_PARAMS[key]}`,
            label: t(`views.${key}`),
            current: key === view,
          }))}
        />
        {view === "calendar" ? calendar() : view === "ideas" ? ideasView() : publishedView()}
      </section>
      <EntrySection id="strategie" section="POST_RULE" entries={rules} messages={messages} />
    </CoulissesShell>
  );
}
