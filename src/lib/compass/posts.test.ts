import { describe, expect, it } from "vitest";
import {
  calendarWeeks,
  ideas,
  postPreview,
  postStats,
  postsOfWeek,
  postViewFrom,
  publishingStreak,
  type PostItem,
} from "./posts";

const post = (title: string, values: Partial<PostItem> = {}): PostItem => ({
  title,
  pillar: "BUILD",
  status: "IDEA",
  date: null,
  impressions: null,
  createdAt: new Date(Date.UTC(2026, 11, 3)),
  ...values,
});

describe("postPreview", () => {
  it("coupe après 210 caractères, à la fin d'un mot", () => {
    expect(postPreview("Court.")).toEqual({ text: "Court.", cut: false });
    const long = "mot ".repeat(80);
    const preview = postPreview(long);
    expect(preview.cut).toBe(true);
    expect(preview.text.length).toBeLessThanOrEqual(210);
    expect(preview.text.endsWith("mot")).toBe(true);
  });
});

describe("calendarWeeks", () => {
  it("donne la semaine passée, celle-ci et sept suivantes, le mercredi, avec un thème qui tourne", () => {
    const weeks = calendarWeeks("2026-12-07");
    expect(weeks).toHaveLength(9);
    expect(weeks[1]).toMatchObject({ offset: 0, monday: "2026-12-07", wednesday: "2026-12-09" });
    expect(weeks[0]?.monday).toBe("2026-11-30");
    expect(new Set(weeks.slice(1, 5).map((w) => w.suggestedPillar)).size).toBe(4);
    // Le mercredi 2 décembre tombe dans la première semaine du mois : post en anglais.
    expect(weeks[0]?.english).toBe(true);
    expect(weeks[1]?.english).toBe(false);
  });

  it("range les posts datés dans leur semaine", () => {
    const posts = [
      post("mer", { date: "2026-12-09" }),
      post("dim", { date: "2026-12-13" }),
      post("après", { date: "2026-12-14" }),
    ];
    expect(postsOfWeek(posts, "2026-12-07").map((p) => p.title)).toEqual(["mer", "dim"]);
  });
});

describe("statistiques", () => {
  const posts = [
    post("a", { status: "PUBLISHED", date: "2026-12-02", impressions: 1000 }),
    post("b", { status: "PUBLISHED", date: "2026-11-25", impressions: 500 }),
    post("c", { status: "PUBLISHED", date: "2026-11-11" }),
    post("brouillon", { status: "DRAFT", date: "2026-12-09" }),
  ];

  it("compte les semaines d'affilée, même si celle-ci n'a pas encore son post", () => {
    expect(publishingStreak(posts, "2026-12-07")).toBe(2);
    expect(publishingStreak(posts, "2026-12-03")).toBe(2);
    expect(publishingStreak([], "2026-12-07")).toBe(0);
  });

  it("donne publiés, série, mois en cours et impressions moyennes", () => {
    expect(postStats(posts, "2026-12-07")).toEqual({
      published: 3,
      streak: 2,
      month: 1,
      avgImpressions: 750,
    });
    expect(postStats([], "2026-12-07").avgImpressions).toBeNull();
  });

  it("garde en réserve les idées et les brouillons sans date, brouillons d'abord", () => {
    const list = ideas([
      post("idée"),
      post("brouillon", { status: "DRAFT" }),
      post("daté", { status: "DRAFT", date: "2026-12-09" }),
      post("publié", { status: "PUBLISHED" }),
    ]);
    expect(list.map((p) => p.title)).toEqual(["brouillon", "idée"]);
    expect(postViewFrom("ideas")).toBe("ideas");
    expect(postViewFrom("x")).toBe("calendar");
  });
});
