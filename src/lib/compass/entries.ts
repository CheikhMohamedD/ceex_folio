/**
 * Le contenu de la Boussole : agenda type, rituels, forces, faiblesses et plans. Chaque
 * section range des entrées du même modèle ; seuls les champs utiles s'y affichent.
 * DEFAULT_ENTRIES reprend le texte de l'artefact : il est créé en base à la première
 * ouverture, puis tout se modifie depuis les Coulisses.
 */
export const SECTIONS = [
  "AGENDA",
  "AGENDA_QUOTE",
  "RITUAL",
  "STRENGTH",
  "STRENGTH_TIP",
  "WEAKNESS",
  "PLAN_30",
  "PLAN_6M",
  "PLAN_3Y",
  "PLAN_3Y_QUOTE",
  "PRINCIPLE",
  "POST_RULE",
] as const;
export type Section = (typeof SECTIONS)[number];

export const TONES = ["NONE", "ACCENT", "GOLD"] as const;
export type Tone = (typeof TONES)[number];

/** Les champs qu'une section montre et édite, en plus du titre, toujours présent. */
export type SectionFields = {
  group?: true;
  label?: true;
  body?: true;
  extra?: true;
  tone?: true;
  done?: true;
};

export const SECTION_FIELDS: Record<Section, SectionFields> = {
  AGENDA: { group: true, label: true, body: true, tone: true },
  AGENDA_QUOTE: {},
  RITUAL: { label: true },
  STRENGTH: { label: true, body: true },
  STRENGTH_TIP: { body: true },
  WEAKNESS: { body: true, extra: true },
  PLAN_30: { group: true, body: true, done: true },
  PLAN_6M: { label: true, body: true, tone: true },
  PLAN_3Y: { group: true },
  PLAN_3Y_QUOTE: {},
  PRINCIPLE: { label: true, body: true },
  POST_RULE: { body: true },
};

/** Les pages de contenu de la Boussole, et leurs sections dans l'ordre d'affichage. */
export const CONTENT_PAGES = {
  agenda: ["AGENDA", "AGENDA_QUOTE", "RITUAL"],
  forces: ["STRENGTH", "STRENGTH_TIP"],
  faiblesses: ["WEAKNESS"],
  plans: ["PLAN_30", "PLAN_6M", "PLAN_3Y", "PLAN_3Y_QUOTE", "PRINCIPLE"],
  publications: ["POST_RULE"],
} as const satisfies Record<string, readonly Section[]>;
export type ContentPage = keyof typeof CONTENT_PAGES;

export type EntryItem = {
  id: string;
  section: Section;
  group: string;
  position: number;
  label: string | null;
  title: string;
  body: string | null;
  extra: string | null;
  tone: Tone;
  done: boolean;
};

/**
 * Les entrées d'une section, rangées par bloc : les blocs dans l'ordre de leur première
 * entrée, les entrées par position. Une section sans bloc en a un seul, sans nom.
 */
export function groupEntries<T extends Pick<EntryItem, "group" | "position">>(
  entries: readonly T[],
): Array<{ group: string; entries: T[] }> {
  const sorted = [...entries].sort((a, b) => a.position - b.position);
  const groups: Array<{ group: string; entries: T[] }> = [];
  for (const entry of sorted) {
    const found = groups.find((group) => group.group === entry.group);
    if (found) found.entries.push(entry);
    else groups.push({ group: entry.group, entries: [entry] });
  }
  return groups;
}

/** Progression du plan à 30 jours. */
export function planProgress(entries: readonly Pick<EntryItem, "done">[]) {
  return { done: entries.filter((entry) => entry.done).length, total: entries.length };
}

export type DefaultEntry = {
  section: Section;
  group?: string;
  label?: string;
  title: string;
  body?: string;
  extra?: string;
  tone?: Tone;
};

const MORNING = "Matin : le bloc sacré";
const DAY = "Journée : le travail visible";
const EVENING = "Soir : recharge et ancrage";

export const DEFAULT_ENTRIES: readonly DefaultEntry[] = [
  // Agenda type
  {
    section: "AGENDA",
    group: MORNING,
    label: "05h30",
    title: "Fajr + silence (20 min)",
    body: "Ne pas toucher le téléphone. C'est ton ancrage journalier.",
    tone: "ACCENT",
  },
  {
    section: "AGENDA",
    group: MORNING,
    label: "06h00",
    title: "Carnet de bord (10 min)",
    body: "1 frustration observée hier · 1 idée produit · 1 intention pour la journée",
  },
  {
    section: "AGENDA",
    group: MORNING,
    label: "06h15",
    title: "Deep work #1 : projet personnel (90 min)",
    body: "Seetalma, TTC ou ton prochain produit. Avant les emails, avant Slack.",
    tone: "GOLD",
  },
  {
    section: "AGENDA",
    group: MORNING,
    label: "07h45",
    title: "Sport / marche (30 min)",
    body: "Corps = capital. Le 4 s'épuise en portant tout. Décharge physique obligatoire.",
  },
  {
    section: "AGENDA",
    group: DAY,
    label: "08h30",
    title: "Travail principal (job / freelance)",
    body: "Full focus. Pas de multitâche. Une tâche complexe par matinée.",
  },
  {
    section: "AGENDA",
    group: DAY,
    label: "12h30",
    title: "Déjeuner + 1 conversation humaine",
    body: "Parle à quelqu'un hors de la tech. Commerçant, médecin, artisan. 15 min.",
  },
  {
    section: "AGENDA",
    group: DAY,
    label: "14h00",
    title: "Deep work #2 : tech ou visibilité (90 min)",
    body: "Alternance : 1 jour → code · 1 jour → 1 post LinkedIn / article technique",
    tone: "GOLD",
  },
  {
    section: "AGENDA",
    group: DAY,
    label: "16h00",
    title: "Veille tech Afrique (15 min)",
    body: "Startups levées, besoins marché, opportunités. Nourrit ton radar produit.",
  },
  {
    section: "AGENDA",
    group: EVENING,
    label: "18h30",
    title: "Famille / proches (sanctuarisé)",
    body: "Pas d'écran. Ta force vient aussi de tes racines.",
    tone: "ACCENT",
  },
  {
    section: "AGENDA",
    group: EVENING,
    label: "20h30",
    title: "Lecture (30 min)",
    body: "Alternance : 1 livre tech/produit · 1 livre business/biographie",
  },
  {
    section: "AGENDA",
    group: EVENING,
    label: "21h30",
    title: "Clôture + Witr",
    body: "Revue du carnet, préparation du lendemain (5 min). Couper les écrans.",
  },
  {
    section: "AGENDA_QUOTE",
    title: "La discipline n'est pas une prison. C'est le chemin de vie 4 qui te libère.",
  },
  { section: "RITUAL", label: "Lundi matin", title: "Revue des objectifs de la semaine (30 min)" },
  { section: "RITUAL", label: "Mercredi", title: "1 post LinkedIn / thread technique publié" },
  {
    section: "RITUAL",
    label: "Vendredi",
    title: "Jumu'ah + bilan de la semaine (ce qui a avancé, ce qui bloque)",
  },
  { section: "RITUAL", label: "Samedi", title: "Session projet personnel de 3h sans interruption" },
  { section: "RITUAL", label: "Dimanche soir", title: "Planification de la semaine suivante" },

  // Forces
  {
    section: "STRENGTH",
    label: "🏗️",
    title: "Architecture",
    body: "Tu penses en systèmes. Docker, K8s, ERPs : tu construis pour durer.",
  },
  {
    section: "STRENGTH",
    label: "🧭",
    title: "Vision produit",
    body: "TTC, Seetalma : tu identifies des besoins réels avant d'autres.",
  },
  {
    section: "STRENGTH",
    label: "🎨",
    title: "Créativité",
    body: "Intuition forte, pensée globale, connexions inattendues.",
  },
  {
    section: "STRENGTH",
    label: "🕌",
    title: "Ancrage spirituel",
    body: "Ta foi est une boussole morale et une source de résilience rare.",
  },
  {
    section: "STRENGTH_TIP",
    title: "Architecture",
    body: "Écris des ADR (Architecture Decision Records) sur tes projets. Ça te différencie immédiatement des devs qui codent sans documenter.",
  },
  {
    section: "STRENGTH_TIP",
    title: "Vision produit",
    body: "Tiens ton carnet d'idées à jour. Chaque frustration que tu observes au Sénégal est une opportunité de produit.",
  },
  {
    section: "STRENGTH_TIP",
    title: "Créativité",
    body: "Alterne les contextes : code le matin, conversations humaines l'après-midi. Ton cerveau a besoin de stimulations variées.",
  },
  {
    section: "STRENGTH_TIP",
    title: "Ancrage spirituel",
    body: "Utilise les 5 prières comme des micro-pauses de décompression. Le Vierge accumule, l'Islam enseigne le lâcher-prise. C'est ton équilibre.",
  },

  // Faiblesses
  {
    section: "WEAKNESS",
    title: "Invisibilité : tu construis sans montrer",
    body: "Tu livres de bons projets mais peu de gens le savent. En Afrique tech, la visibilité = les opportunités.",
    extra: "1 post LinkedIn par semaine sur ce que tu construis. Pas parfait, publié.",
  },
  {
    section: "WEAKNESS",
    title: "Perfectionnisme paralysant : le 4 veut tout finir avant de montrer",
    body: "Seetalma, TTC : combien de projets sont « presque prêts » depuis des mois ?",
    extra:
      "Règle du MVP 80 % : si c'est utilisable, c'est livrable. L'utilisateur ne voit pas tes 20 %.",
  },
  {
    section: "WEAKNESS",
    title: "Isolation : tu portes tout seul",
    body: "Le chemin de vie 4 résiste à déléguer. Mais un fondateur qui fait tout seul ne scale pas.",
    extra:
      "Identifie 1 personne complémentaire (designer, commercial) et commence à collaborer sur un projet.",
  },
  {
    section: "WEAKNESS",
    title: "Networking faible : la tech sénégalaise est un village",
    body: "Les opportunités ici viennent par les relations, pas les CV.",
    extra: "1 événement tech / meetup par mois à Dakar. Juste être présent suffit au début.",
  },
  {
    section: "WEAKNESS",
    title: "Anglais professionnel : le marché international parle anglais",
    body: "Tes projets méritent une audience au-delà du Sénégal francophone.",
    extra: "1 post en anglais par mois sur dev.to ou Medium. Commence petit.",
  },

  // Plan à 30 jours
  {
    section: "PLAN_30",
    group: "Semaine 1 : poser les bases",
    title: "Créer ton carnet de bord (physique ou Notion)",
    body: "Format : date · frustration observée · idée produit · intention du jour",
  },
  {
    section: "PLAN_30",
    group: "Semaine 1 : poser les bases",
    title: "Mettre à jour ton profil LinkedIn",
    body: "Titre : « Software Engineer · React Native · Angular · K8s · Building @Seetalma »",
  },
  {
    section: "PLAN_30",
    group: "Semaine 1 : poser les bases",
    title: "Publier ton 1er post technique",
    body: "Sujet : une décision d'architecture que tu as prise sur un projet récent",
  },
  {
    section: "PLAN_30",
    group: "Semaine 1 : poser les bases",
    title: "Définir ton horaire de deep work fixe",
    body: "Bloquer 06h15–07h45 dans ton calendrier, tous les jours",
  },
  {
    section: "PLAN_30",
    group: "Semaine 2 : visibilité",
    title: "Déployer une version live de Seetalma ou TTC",
    body: "Même une landing page. Quelque chose avec une URL réelle.",
  },
  {
    section: "PLAN_30",
    group: "Semaine 2 : visibilité",
    title: "Contacter 3 personnes de la tech sénégalaise sur LinkedIn",
    body: "Pas pour vendre : juste pour te présenter et échanger.",
  },
  {
    section: "PLAN_30",
    group: "Semaine 2 : visibilité",
    title: "2e post LinkedIn publié",
    body: "Sujet : une leçon apprise sur ton projet perso",
  },
  {
    section: "PLAN_30",
    group: "Semaines 3 et 4 : momentum",
    title: "Trouver un partenaire ou mentor tech à Dakar",
    body: "1 café avec quelqu'un qui a 2-3 ans d'avance sur toi",
  },
  {
    section: "PLAN_30",
    group: "Semaines 3 et 4 : momentum",
    title: "Faire tester ton projet à 5 personnes réelles",
    body: "Pas des amis développeurs : des utilisateurs potentiels",
  },
  {
    section: "PLAN_30",
    group: "Semaines 3 et 4 : momentum",
    title: "Bilan du mois (30 min)",
    body: "Ce qui a avancé · ce qui a bloqué · 1 ajustement pour le mois suivant",
  },

  // Plan à 6 mois
  {
    section: "PLAN_6M",
    label: "Mois 1-2 · Fondations",
    title: "Construire ta présence publique",
    body: "8 posts LinkedIn publiés. 1 projet live avec des utilisateurs réels. Ton nom commence à circuler dans la tech dakaroise. Tu documentes ce que tu construis.",
    tone: "ACCENT",
  },
  {
    section: "PLAN_6M",
    label: "Mois 2-3 · Validation",
    title: "Valider ton idée produit principale",
    body: "Seetalma ou un autre projet : 20 utilisateurs actifs minimum. Tu comprends pourquoi ils restent ou partent. Tu itères vite. Pas de perfectionnisme : données d'abord.",
  },
  {
    section: "PLAN_6M",
    label: "Mois 3-4 · Réseau",
    title: "Intégrer l'écosystème startup Dakar",
    body: "3 événements tech fréquentés. 1 communauté rejointe (CTIC Dakar, Orange Fab, etc.). Tu connais les acteurs clés. Tu n'es plus un inconnu dans la pièce.",
  },
  {
    section: "PLAN_6M",
    label: "Mois 4-5 · Revenus",
    title: "Générer tes premiers revenus propres",
    body: "Freelance, consulting, ou 1ers clients payants sur ton produit. Objectif : 200 000 FCFA/mois hors salaire. Prouve que tu peux monétiser ce que tu construis.",
    tone: "GOLD",
  },
  {
    section: "PLAN_6M",
    label: "Mois 6 · Pivot ou accélération",
    title: "La décision stratégique",
    body: "Avec les données des 5 mois : est-ce que tu doubles sur le produit qui marche ? Tu cherches un co-fondateur ? Tu négocies une promotion IC4 ? Ce mois est ton point de décision.",
    tone: "GOLD",
  },

  // Vision à 3 ans
  {
    section: "PLAN_3Y",
    group: "An 1 : le Bâtisseur visible",
    title: "Profil LinkedIn reconnu dans la tech sénégalaise (+500 abonnés, contenu régulier)",
  },
  {
    section: "PLAN_3Y",
    group: "An 1 : le Bâtisseur visible",
    title: "1 produit avec 100+ utilisateurs actifs et revenus récurrents (même modestes)",
  },
  {
    section: "PLAN_3Y",
    group: "An 1 : le Bâtisseur visible",
    title: "Passage IC4 Senior Engineer ou première expérience de leadership technique",
  },
  {
    section: "PLAN_3Y",
    group: "An 1 : le Bâtisseur visible",
    title: "Réseau de 10 personnes clés dans l'écosystème startup Afrique de l'Ouest",
  },
  {
    section: "PLAN_3Y",
    group: "An 2 : le Leader technique",
    title: "CTO d'une startup ou Lead Technique reconnu, encadrant d'autres développeurs",
  },
  {
    section: "PLAN_3Y",
    group: "An 2 : le Leader technique",
    title: "Produit à 1 000+ utilisateurs ou revenus couvrant 50 % de ton salaire actuel",
  },
  {
    section: "PLAN_3Y",
    group: "An 2 : le Leader technique",
    title: "1re conférence tech donnée (Dakar, Abidjan, ou en ligne)",
  },
  {
    section: "PLAN_3Y",
    group: "An 2 : le Leader technique",
    title: "Mentor pour 1-2 développeurs juniors sénégalais",
  },
  {
    section: "PLAN_3Y",
    group: "An 3 : le Fondateur",
    title: "Fondateur ou co-fondateur d'une structure tech avec impact mesurable au Sénégal",
  },
  {
    section: "PLAN_3Y",
    group: "An 3 : le Fondateur",
    title: "Revenus du produit dépassant le salaire employé, ou levée de fonds en cours",
  },
  {
    section: "PLAN_3Y",
    group: "An 3 : le Fondateur",
    title: "Voix reconnue dans la tech africaine : interviews, articles, communauté",
  },
  {
    section: "PLAN_3Y",
    group: "An 3 : le Fondateur",
    title: "Équipe de 3-5 personnes que tu as formées et qui avancent sans toi",
  },
  {
    section: "PLAN_3Y_QUOTE",
    title:
      "Dans 3 ans, tu n'es pas encore à l'arrivée. Mais tu seras clairement sur le bon chemin, et les gens autour de toi le sauront.",
  },
  {
    section: "PRINCIPLE",
    label: "🔨",
    title: "Construire",
    body: "1 projet live en permanence. Toujours quelque chose qui avance.",
  },
  {
    section: "PRINCIPLE",
    label: "📢",
    title: "Montrer",
    body: "1 contenu par semaine minimum. Rendre visible ce que tu construis.",
  },
  {
    section: "PRINCIPLE",
    label: "🔁",
    title: "Répéter",
    body: "Consistance sur 3 ans. Le talent sans régularité ne crée rien.",
  },

  // Publications : la stratégie en bref
  {
    section: "POST_RULE",
    title: "Rythme",
    body: "1 post par semaine, le mercredi. 1 post en anglais par mois (la première semaine du mois).",
  },
  {
    section: "POST_RULE",
    title: "Construire",
    body: "Les coulisses de tes projets : décisions, obstacles, avancées.",
  },
  {
    section: "POST_RULE",
    title: "Apprendre",
    body: "Une leçon technique concrète, une erreur résolue.",
  },
  {
    section: "POST_RULE",
    title: "Fintech et Afrique",
    body: "Ton regard sur l'écosystème, toujours relié au business.",
  },
  { section: "POST_RULE", title: "Design", body: "Un avant/après, ta démarche visuelle." },
  {
    section: "POST_RULE",
    title: "Écriture",
    body: "Une accroche en 2 lignes, une seule idée, une question à la fin.",
  },
  {
    section: "POST_RULE",
    title: "Garde-fou",
    body: "Rien de confidentiel sur Cofina (clients, systèmes, chiffres internes).",
  },
  {
    section: "POST_RULE",
    title: "Bilan",
    body: "Le dernier mercredi du mois, regarde les résultats et garde ce qui marche.",
  },
];

/** Les entrées par défaut, numérotées dans leur section (positions espacées de 10). */
export function defaultEntryRows() {
  const counters = new Map<Section, number>();
  return DEFAULT_ENTRIES.map((entry) => {
    const position = (counters.get(entry.section) ?? 0) + 10;
    counters.set(entry.section, position);
    return { ...entry, group: entry.group ?? "", position };
  });
}
