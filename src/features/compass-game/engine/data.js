/* Ce que le jeu sait d'avance : domaines, tailles, horizons, pages et rangs.
   Les domaines portent des noms neutres : tes propres mots viennent de ta fiche (profil/domaines). */
export const DOM = [
  {
    id: "maison",
    n: "Maison",
    s: "Réparer, ranger, embellir : un foyer qui te porte au lieu de te freiner.",
    i: "home",
    p: "vie",
  },
  {
    id: "couple",
    n: "Couple",
    s: "Du temps à deux et des promesses tenues.",
    i: "heart",
    p: "vie",
  },
  {
    id: "famille",
    n: "Famille",
    s: "Garder le lien : appeler, noter, être présent pour les tiens.",
    i: "users-group",
    p: "vie",
  },
  {
    id: "sante",
    n: "Santé",
    s: "Corps, sommeil, énergie : le carburant de tout le reste.",
    i: "heartbeat",
    p: "vie",
  },
  {
    id: "esprit",
    n: "Spiritualité",
    s: "Pratique et recueillement : ta racine la plus profonde.",
    i: "moon-stars",
    p: "vie",
  },
  {
    id: "voyages",
    n: "Voyages",
    s: "Partir, apprendre ailleurs, revenir avec des idées.",
    i: "plane-departure",
    p: "vie",
  },
  {
    id: "entre",
    n: "Entrepreneuriat",
    s: "Les projets que tu fais grandir, de l’idée à la fondation.",
    i: "building-skyscraper",
    p: "bat",
  },
  {
    id: "free",
    n: "Freelance",
    s: "Des clients servis, une offre claire, un nom qui circule.",
    i: "palette",
    p: "bat",
  },
  {
    id: "sal",
    n: "Salarié",
    s: "Ton métier au quotidien, et tout ce qu’il t’apprend.",
    i: "briefcase",
    p: "bat",
  },
  {
    id: "ops",
    n: "Ops perso",
    s: "Abonnements, serveurs, agents : la machine qui tourne sans toi.",
    i: "settings-automation",
    p: "bat",
  },
  {
    id: "id",
    n: "Identité",
    s: "Ton profil, ton portfolio, ta voix : ce que les gens retiennent.",
    i: "fingerprint",
    p: "bat",
  },
];
export const SZ = {
  r: ["rapide", 20, "bolt"],
  c: ["chantier", 60, "hammer"],
  p: ["projet", 150, "stack-2"],
};
export const HZ = {
  ct: ["Court terme", "3 mois", 300, "flag-3"],
  mt: ["Moyen terme", "1 an", 800, "building-castle"],
  lt: ["Long terme", "3 ans et +", 2000, "crown"],
};
export const HOR = ["ct", "mt", "lt"],
  ZI = { ct: 0, mt: 1, lt: 2 };
export const FILTRES = [
  ["dispo", "Disponibles"],
  ["verrou", "Verrouillées"],
  ["fait", "Acquises"],
  ["boss", "Boss"],
  ["tout", "Toutes"],
];
export const PAGES = ["carte", "boss", "journal", "core"],
  NOMS = { carte: "La carte", boss: "Les boss", journal: "Journal", core: "Cheikh Core" };
/* Rangs : du réveil à la fondation */
export const RANGS = [
  [1, "Éveillé"],
  [3, "Éclaireur"],
  [5, "Bâtisseur"],
  [8, "Architecte"],
  [12, "Fondateur"],
];
export const rangDe = (l) => RANGS.filter((r) => l >= r[0]).pop()[1];
