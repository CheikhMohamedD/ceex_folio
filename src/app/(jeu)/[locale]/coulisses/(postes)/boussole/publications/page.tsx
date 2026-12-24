import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AddPanel, EditPanel } from "@/components/coulisses/add-panel";
import { Tabs } from "@/components/coulisses/chapters";
import { deleteCopy } from "@/components/coulisses/delete-copy";
import { DeletePanel } from "@/components/coulisses/delete-panel";
import { formMessages } from "@/components/coulisses/form-messages";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { Journal, type JournalEntry, type JournalGroup } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { Panel } from "@/components/coulisses/panel";
import { Gain, Parchment } from "@/components/coulisses/parchment";
import { postFormCopy } from "@/features/compass/copy";
import { entryKit } from "@/features/compass/entry-sheet";
import { NotebookChapters } from "@/features/compass/notebook-chapters";
import { removePost } from "@/features/compass/post-actions";
import { PostForm, type PostFormValues } from "@/features/compass/post-form";
import { getCompassPosts, type PostRecord } from "@/features/compass/queries";
import { parseYmd, shortDate, ymd } from "@/lib/compass/dates";
import {
  calendarWeeks,
  ideas,
  postPreview,
  postsOfWeek,
  postStats,
  publishedPosts,
  type PostStatus,
} from "@/lib/compass/posts";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.pages.posts" });
  return { title: t("meta") };
}

const IMAGE = "id";
const NUMBER = new Intl.NumberFormat("fr-FR");
const VIEWS = [
  { key: "calendar", param: null },
  { key: "ideas", param: "idees" },
  { key: "published", param: "publies" },
  { key: "rules", param: "strategie" },
] as const;
const ICONS: Record<PostStatus, CoulissesIcon> = {
  IDEA: "bulb",
  DRAFT: "pencil",
  SCHEDULED: "calendar-check",
  PUBLISHED: "send",
};
const SUGGESTED = "semaine-";

/** Le calendrier éditorial LinkedIn : un post par semaine, le mercredi. */
export default async function PostsPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/publications">) {
  const { vue, voir } = await searchParams;
  const { posts, rules } = await getCompassPosts();
  const [t, tPage, tForm, messages, remove, formCopy, kit] = await Promise.all([
    getTranslations("coulisses.compass.posts"),
    getTranslations("coulisses.compass.pages.posts"),
    getTranslations("coulisses.form"),
    formMessages(),
    deleteCopy(),
    postFormCopy(),
    entryKit(),
  ]);
  const today = ymd();
  const view = VIEWS.find((entry) => entry.param === vue) ?? VIEWS[0];
  const stats = postStats(posts, today);
  const published = publishedPosts(posts);

  const sheet = (post: PostRecord) => {
    const date = post.date ? parseYmd(post.date) : null;
    const preview = postPreview(post.body ?? "");
    return (
      <Parchment
        image={IMAGE}
        title={post.title || t("untitled")}
        tags={[
          {
            text: t(`statuses.${post.status}`),
            tone: post.status === "PUBLISHED" ? "fait" : "dispo",
          },
          ...(post.lang === "EN" ? [{ text: t("langs.EN") }] : []),
        ]}
        aside={t(`pillars.${post.pillar}`)}
        actions={
          <>
            <EditPanel
              label={t("edit")}
              eyebrow={tPage("title")}
              title={post.title || t("untitled")}
              image={IMAGE}
              closeLabel={tForm("closePanel")}
              wide
            >
              <PostForm copy={formCopy} submit={t("form.save")} messages={messages} values={post} />
            </EditPanel>
            <DeletePanel
              id={post.id}
              name={post.title || t("untitled")}
              copy={remove}
              action={removePost}
            />
          </>
        }
      >
        {post.status === "PUBLISHED" ? (
          <Gain value={NUMBER.format(post.impressions ?? 0)}>
            {t("form.impressions")}
            <br />
            {t("reach", {
              reactions: String(post.reactions ?? 0),
              comments: String(post.comments ?? 0),
            })}
          </Gain>
        ) : null}
        {date ? <p>{t("onDate", { date: shortDate(date) })}</p> : null}
        <h4>{t("form.preview")}</h4>
        <p className="brut">
          {preview.text || t("form.previewEmpty")}
          {preview.cut ? ` ${t("form.more")}` : ""}
        </p>
      </Parchment>
    );
  };

  const entry = (post: PostRecord): JournalEntry => {
    const date = post.date ? parseYmd(post.date) : null;
    return {
      id: post.id,
      tone: post.status === "PUBLISHED" ? "fait" : "dispo",
      icon: ICONS[post.status],
      title: post.title || t("untitled"),
      notes: [
        { text: t(`statuses.${post.status}`) },
        { text: t(`pillars.${post.pillar}`) },
        ...(date ? [{ text: shortDate(date) }] : []),
      ],
      value: post.impressions
        ? { text: NUMBER.format(post.impressions), unit: t("views.unit") }
        : undefined,
      detail: sheet(post),
    };
  };

  /** Une semaine sans post n'est pas vide : elle propose un thème, et le bouton pour s'y mettre. */
  const suggestion = (week: ReturnType<typeof calendarWeeks>[number]): JournalEntry => {
    const pillar = t(`pillars.${week.suggestedPillar}`);
    const values: PostFormValues = {
      pillar: week.suggestedPillar,
      lang: week.english ? "EN" : "FR",
      status: "DRAFT",
      date: week.wednesday,
    };
    const label = t("planTitle", { pillar });
    return {
      id: `${SUGGESTED}${week.monday}`,
      tone: "verrou",
      icon: "calendar-plus",
      title: label,
      notes: [{ text: t("free") }, ...(week.english ? [{ text: t("langs.EN") }] : [])],
      detail: (
        <Parchment
          image={IMAGE}
          title={label}
          tags={[{ text: t("free"), tone: "verrou" }]}
          aside={t("weeks.wednesday", {
            date: shortDate(parseYmd(week.wednesday) ?? new Date()),
          })}
          actions={
            <div className="duo-p">
              <Panel
                trigger={
                  <>
                    <kbd aria-hidden="true">A</kbd>
                    {t("write")}
                  </>
                }
                triggerClass="btn or"
                shortcut="a"
                hint={t("write")}
                eyebrow={tPage("title")}
                title={label}
                image={`/coulisses/boussole/images/${IMAGE}.webp`}
                closeLabel={tForm("closePanel")}
                wide
              >
                <PostForm
                  copy={formCopy}
                  submit={t("form.submit")}
                  messages={messages}
                  values={values}
                />
              </Panel>
            </div>
          }
        >
          <p>{t(week.english ? "planEnglish" : "plan", { pillar })}</p>
        </Parchment>
      ),
    };
  };

  function groupsFor(): JournalGroup[] {
    switch (view.key) {
      case "calendar":
        return calendarWeeks(today).flatMap((week) => {
          const list = postsOfWeek(posts, week.monday);
          if (week.offset === -1 && list.length === 0) return [];
          return [
            {
              key: week.monday,
              title:
                week.offset === 0
                  ? t("weeks.thisWeek")
                  : week.offset === -1
                    ? t("weeks.lastWeek")
                    : t("weeks.weekOf", { date: shortDate(parseYmd(week.monday) ?? new Date()) }),
              note: t("weeks.wednesday", {
                date: shortDate(parseYmd(week.wednesday) ?? new Date()),
              }),
              entries: list.length > 0 ? list.map(entry) : [suggestion(week)],
            },
          ];
        });
      case "ideas":
        return [{ key: "ideas", title: t("views.ideas"), entries: ideas(posts).map(entry) }];
      case "published":
        return [{ key: "published", title: t("views.published"), entries: published.map(entry) }];
      case "rules":
        return kit.groups("POST_RULE", rules);
    }
  }

  const emptyText = {
    calendar: t("emptyIdeas"),
    ideas: t("emptyIdeas"),
    published: t("emptyPublished"),
    rules: tForm("nothing"),
  }[view.key];
  const counts = {
    calendar: undefined,
    ideas: ideas(posts).length,
    published: published.length,
    rules: rules.length,
  };

  const add = (repeated = false) =>
    view.key === "rules" ? (
      kit.add("POST_RULE", rules, repeated)
    ) : (
      <AddPanel
        repeated={repeated}
        label={t("addShort")}
        eyebrow={tPage("title")}
        title={t("add")}
        image={IMAGE}
        closeLabel={tForm("closePanel")}
        wide
      >
        <PostForm
          copy={formCopy}
          submit={t("form.submit")}
          messages={messages}
          values={{ pillar: "BUILD", lang: "FR", status: "IDEA", date: null }}
        />
      </AddPanel>
    );

  return (
    <Journal
      title={tPage("short")}
      copy={await journalCopy(t("search"))}
      initial={linkedEntry(voir)}
      chapters={<NotebookChapters current="publications" />}
      tabs={
        <Tabs
          label={t("views.label")}
          items={VIEWS.map((item) => ({
            key: item.key,
            href: `/coulisses/boussole/publications${item.param ? `?vue=${item.param}` : ""}`,
            label: t(`views.${item.key}`),
            count: counts[item.key],
            current: item.key === view.key,
          }))}
        />
      }
      tools={add()}
      banner={
        view.key === "calendar" || view.key === "published" ? (
          <dl className="pc-st quatre" aria-label={t("stats.label")}>
            {(
              [
                ["published", String(stats.published)],
                ["streak", String(stats.streak)],
                ["month", String(stats.month)],
                ["avg", stats.avgImpressions === null ? "—" : NUMBER.format(stats.avgImpressions)],
              ] as const
            ).map(([key, value]) => (
              <div key={key}>
                <dt>{t(`stats.${key}`)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : undefined
      }
      empty={
        <>
          <p>{emptyText}</p>
          {add(true)}
        </>
      }
      groups={groupsFor()}
    />
  );
}
