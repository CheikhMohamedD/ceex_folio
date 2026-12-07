import { addDays, mondayOf, parseYmd, ymd } from "./dates";

/**
 * Le calendrier éditorial LinkedIn : un post par semaine, le mercredi, quatre thèmes en
 * rotation, un post en anglais par mois (la première semaine).
 */
export const PILLARS = ["BUILD", "LEARN", "FINTECH", "DESIGN"] as const;
export type Pillar = (typeof PILLARS)[number];

export const POST_STATUSES = ["IDEA", "DRAFT", "SCHEDULED", "PUBLISHED"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const POST_LANGS = ["FR", "EN"] as const;
export type PostLang = (typeof POST_LANGS)[number];

/** Ce que LinkedIn montre avant « … plus », et la longueur maximale d'un post. */
export const PREVIEW_LENGTH = 210;
export const MAX_POST_LENGTH = 3000;

export type PostItem = {
  title: string;
  pillar: Pillar;
  status: PostStatus;
  /** « AAAA-MM-JJ », ou null. */
  date: string | null;
  impressions: number | null;
  createdAt: Date;
};

/** Le début du post tel que LinkedIn l'affiche, coupé à la fin d'un mot. */
export function postPreview(body: string): { text: string; cut: boolean } {
  if (body.length <= PREVIEW_LENGTH) return { text: body, cut: false };
  return { text: body.slice(0, PREVIEW_LENGTH).replace(/\s+\S*$/, ""), cut: true };
}

/** Numéro de semaine absolu d'un lundi : il fait tourner les quatre thèmes. */
function weekIndex(monday: Date): number {
  return Math.floor(monday.getTime() / (7 * 86_400_000));
}

export type CalendarWeek = {
  /** -1 : la semaine passée ; 0 : celle-ci ; puis les sept suivantes. */
  offset: number;
  monday: string;
  wednesday: string;
  suggestedPillar: Pillar;
  /** La première semaine du mois (mercredi ≤ 7) : le post du mois en anglais. */
  english: boolean;
};

/** La semaine passée, celle-ci et les sept suivantes. */
export function calendarWeeks(today = ymd()): CalendarWeek[] {
  const start = mondayOf(parseYmd(today) ?? new Date());
  return Array.from({ length: 9 }, (_, index) => {
    const offset = index - 1;
    const monday = addDays(start, offset * 7);
    const wednesday = addDays(monday, 2);
    return {
      offset,
      monday: ymd(monday),
      wednesday: ymd(wednesday),
      suggestedPillar: PILLARS[((weekIndex(monday) % 4) + 4) % 4] ?? "BUILD",
      english: wednesday.getUTCDate() <= 7,
    };
  });
}

/** Les posts datés de la semaine qui commence ce lundi. */
export function postsOfWeek<T extends PostItem>(posts: readonly T[], monday: string): T[] {
  const end = ymd(addDays(parseYmd(monday) ?? new Date(), 6));
  return posts
    .filter((post) => post.date !== null && post.date >= monday && post.date <= end)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

const published = (post: PostItem) => post.status === "PUBLISHED";

/** Semaines d'affilée avec un post publié, en comptant celle-ci si elle en a déjà un. */
export function publishingStreak(posts: readonly PostItem[], today = ymd()): number {
  const weeks = new Set(
    posts
      .filter((post) => published(post) && post.date)
      .flatMap((post) => {
        const date = parseYmd(post.date ?? "");
        return date ? [ymd(mondayOf(date))] : [];
      }),
  );
  let monday = mondayOf(parseYmd(today) ?? new Date());
  if (!weeks.has(ymd(monday))) monday = addDays(monday, -7);
  let streak = 0;
  while (weeks.has(ymd(monday))) {
    streak += 1;
    monday = addDays(monday, -7);
  }
  return streak;
}

export type PostStats = {
  published: number;
  streak: number;
  month: number;
  avgImpressions: number | null;
};

export function postStats(posts: readonly PostItem[], today = ymd()): PostStats {
  const done = posts.filter(published);
  const month = today.slice(0, 7);
  const measured = done
    .filter((post) => (post.impressions ?? 0) > 0)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, 4);
  return {
    published: done.length,
    streak: publishingStreak(posts, today),
    month: done.filter((post) => post.date?.startsWith(month)).length,
    avgImpressions: measured.length
      ? Math.round(
          measured.reduce((sum, post) => sum + (post.impressions ?? 0), 0) / measured.length,
        )
      : null,
  };
}

/** Idées et brouillons sans date : les brouillons d'abord, puis du plus ancien au plus récent. */
export function ideas<T extends PostItem>(posts: readonly T[]): T[] {
  const rank = (status: PostStatus) => (status === "DRAFT" ? 0 : status === "SCHEDULED" ? 1 : 2);
  return posts
    .filter((post) => !published(post) && (!post.date || post.status === "IDEA"))
    .sort(
      (a, b) => rank(a.status) - rank(b.status) || a.createdAt.getTime() - b.createdAt.getTime(),
    );
}

export function publishedPosts<T extends PostItem>(posts: readonly T[]): T[] {
  return posts.filter(published).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export const POST_VIEWS = ["calendar", "ideas", "published"] as const;
export type PostView = (typeof POST_VIEWS)[number];

export function postViewFrom(value: unknown): PostView {
  return POST_VIEWS.find((view) => view === value) ?? "calendar";
}
