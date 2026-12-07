import { describe, expect, it } from "vitest";
import { parseCompassExport } from "./import";

const NOW = new Date(Date.UTC(2026, 11, 7));

describe("parseCompassExport", () => {
  it("refuse ce qui n'est pas un export de la Boussole", () => {
    expect(parseCompassExport(null)).toBeNull();
    expect(parseCompassExport([1, 2])).toBeNull();
    expect(parseCompassExport({ app: "autre chose" })).toBeNull();
  });

  it("traduit un projet de l'artefact : catégorie, statut, chaîne de valeur, notes bornées", () => {
    const result = parseCompassExport(
      {
        projects: [
          {
            id: "proj_city",
            name: "City builder",
            desc: "Un jeu",
            category: "Jeu vidéo",
            status: "En cours",
            feasibility: 3,
            impact: "12",
            revenue: "x",
            createdTs: 1795776300000,
            valueChain: [
              { key: "plan", note: "MVP" },
              { key: "build", note: "Prototype" },
              { key: "inconnue", note: "?" },
            ],
          },
          { id: "", name: "Sans identifiant" },
          { id: "proj_vide" },
        ],
      },
      NOW,
    );
    expect(result?.projects).toHaveLength(1);
    expect(result?.projects[0]).toMatchObject({
      importedId: "proj_city",
      title: "City builder",
      description: "Un jeu",
      category: "video-game",
      status: "IN_PROGRESS",
      feasibilityScore: 3,
      impactScore: 10,
      revenueScore: 5,
      target: null,
      valueChain: [
        { key: "plan", note: "MVP" },
        { key: "obtain-build", note: "Prototype" },
      ],
      createdAt: new Date(1795776300000),
    });
  });

  it("traduit tâches et posts, et lit les dates en secondes comme en millisecondes", () => {
    const result = parseCompassExport(
      {
        tasks: [
          {
            id: "task_a",
            title: "Réunion go-live",
            horizon: "Court terme",
            importance: 1,
            due: "2026-12-04",
            status: "Fait",
            doneAt: "30/11/2026",
            project: "myCofina",
            createdTs: 1795806002,
          },
          {
            id: "task_b",
            title: "Mariage",
            horizon: "",
            importance: 9,
            due: "",
            status: "À faire",
          },
        ],
        posts: [
          {
            id: "post_a",
            title: "Profil LinkedIn",
            pillar: "construire",
            lang: "FR",
            status: "Brouillon",
            date: "2026-12-09",
            body: "Texte",
            impressions: "",
            reactions: "12",
          },
        ],
        checks: { c1: true, c3: true, c2: false, autre: true },
      },
      NOW,
    );
    expect(result?.tasks[0]).toMatchObject({
      horizon: "SHORT",
      importance: 1,
      due: new Date(Date.UTC(2026, 11, 4)),
      status: "DONE",
      doneAt: new Date(Date.UTC(2026, 10, 30)),
      createdAt: new Date(1795806002 * 1000),
    });
    expect(result?.tasks[1]).toMatchObject({
      horizon: null,
      importance: 4,
      due: null,
      status: "TODO",
      doneAt: null,
      createdAt: NOW,
    });
    expect(result?.posts[0]).toMatchObject({
      pillar: "BUILD",
      lang: "FR",
      status: "DRAFT",
      date: new Date(Date.UTC(2026, 11, 9)),
      impressions: null,
      reactions: 12,
    });
    expect(result?.checks).toEqual([1, 3]);
  });

  it("traduit un rêve et ses jalons", () => {
    const result = parseCompassExport(
      {
        dreams: [
          {
            id: "dream_a",
            title: "Fonder Sëlmeñ Group",
            why: "Prouver",
            horizon: "10 ans",
            firststep: "3 échanges",
            milestones: [{ text: "Premier client", done: true }, { text: "" }],
          },
        ],
      },
      NOW,
    );
    expect(result?.dreams[0]).toMatchObject({
      importedId: "dream_a",
      horizon: "10Y",
      firstStep: "3 échanges",
      obstacle: null,
      milestones: [{ text: "Premier client", done: true }],
    });
  });
});
