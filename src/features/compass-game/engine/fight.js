import gsap from "gsap";
import { DOM, rangDe } from "./data.js";
import { ONDE } from "./swell.js";

/* Combats de boss et gardiens de quête.
   Une seule arène, deux règles :
   - Boss : chaque objectif accompli est une attaque. Entre deux attaques, le boss t'interroge sur un autre objectif ; s'il n'est pas à 100 %, il frappe.
   - Gardien : une série de questions propres à la quête. Chaque « oui » brise un sceau ; tous brisés, la quête est acquise.
   Les réponses validées sont gardées dans la quête (champ gq) : elles donnent son avancement en %. */
/* Le combat vit dans son coin : tout ce qu'il emprunte au jeu entre par cette porte. */
export function createFight({
  CL,
  MOB,
  RM,
  S,
  aide,
  boss,
  cocher,
  esc,
  etat,
  fait,
  fmt,
  niv,
  ouvrirDlg,
  oublierPointeur,
  parId,
  poser,
  pres,
  son,
  store,
  succ,
  suivre,
  tout,
  verrou,
  xpDe,
  xpTot,
}) {
  const G = gsap;
  const QG = {},
    CB = {};
  const clef = (t) => {
    let h = 5381;
    for (const c of String(t)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
    return h.toString(36);
  };
  const dors = (ms) => new Promise((r) => setTimeout(r, RM() ? Math.min(ms, 60) : ms));
  const pl = (n, a, b) => (n > 1 ? b : a);

  /* ---------- Qui garde quoi ---------- */
  const GARDES = {
    maison: {
      nom: "Banco",
      de: "golem de terre crue",
      salut: "Une maison se mérite pièce par pièce. Montre-moi les tiennes.",
      perd: "Tes murs tiennent… alors passe, bâtisseur.",
      repasse:
        "Repasse quand tu seras à la hauteur de m’affronter. Une maison à moitié rangée reste une maison en désordre.",
    },
    couple: {
      nom: "Les Hérons",
      de: "gardiens du fil",
      salut: "On avance à deux, ou on n’avance pas. Où en est votre fil ?",
      perd: "Le fil est solide. Volez loin, tous les deux.",
      repasse:
        "Reviens quand tu seras à la hauteur, et ne reviens pas seul : ce combat se gagne à deux.",
    },
    famille: {
      nom: "L’Ancien",
      de: "baobab aux visages",
      salut: "Mes racines se souviennent de chaque appel. Et toi ?",
      perd: "Tes racines boivent à nouveau. Va, mon fils.",
      repasse:
        "Repasse quand tu seras à la hauteur. Un arbre qui oublie ses racines tombe au premier vent.",
    },
    sante: {
      nom: "Gaïndé",
      de: "lion au souffle long",
      salut: "Ton souffle dira la vérité avant toi. En garde.",
      perd: "Beau souffle. Garde-le.",
      repasse:
        "Reviens quand tu seras à la hauteur de m’affronter. Le corps ne négocie pas, il se prépare.",
    },
    esprit: {
      nom: "La Veilleuse",
      de: "chouette à la lampe",
      salut: "Je garde la lampe. Montre-moi ton calme.",
      perd: "Ta lumière tient sans la mienne. Passe.",
      repasse: "Repasse quand tu seras à la hauteur. On n’entre pas ici en courant.",
    },
    voyages: {
      nom: "La Pirogue",
      de: "esprit de la houle",
      salut: "La mer n’emmène que ceux qui ont préparé le départ.",
      perd: "Vent arrière. Embarque.",
      repasse: "Reviens quand tu seras à la hauteur. Partir sans préparation, c’est dériver.",
    },
    entre: {
      nom: "Bâtisseur-Grue",
      de: "buffle des chantiers",
      salut: "Des idées, j’en vois passer tous les jours. Montre-moi du solide.",
      perd: "Ça tient debout. Construis plus haut.",
      repasse:
        "Repasse quand tu seras à la hauteur de m’affronter. Une idée non livrée ne pèse rien sur ma balance.",
    },
    free: {
      nom: "Le Caméléon",
      de: "artisan aux mille couleurs",
      salut: "Je change de couleur pour chaque client. As-tu fini ce que tu as promis ?",
      perd: "Parole tenue. Ton nom circulera.",
      repasse:
        "Reviens quand tu seras à la hauteur. Un client se souvient de ce qui manque, pas de ce qui brille.",
    },
    sal: {
      nom: "La Sentinelle",
      de: "chevalier de verre",
      salut: "Badge, preuves, résultats. Dans cet ordre.",
      perd: "Accès accordé. Prochain étage.",
      repasse:
        "Repasse quand tu seras à la hauteur de m’affronter. On ne change pas une direction avec une intention.",
    },
    ops: {
      nom: "Le Poulpe",
      de: "mécanicien aux huit bras",
      salut: "Huit bras, huit systèmes. Combien des tiens tournent sans toi ?",
      perd: "Tout tourne. Repose-toi, c’est fait pour ça.",
      repasse:
        "Reviens quand tu seras à la hauteur. Ce que tu ne mesures pas finit par te mesurer.",
    },
    id: {
      nom: "Le Masque",
      de: "miroir aux étoiles",
      salut: "Je prends ton visage. Dis-moi lequel est le vrai.",
      perd: "Tu t’es reconnu. Je n’ai plus rien à cacher.",
      repasse:
        "Repasse quand tu seras à la hauteur de m’affronter. On ne se montre pas avant de s’être trouvé.",
    },
  };
  /* L'horizon change la carrure, l'armure et l'aura : un éclaireur à trois mois, un champion à un an, un titan à trois ans */
  const CARRURE = {
    ct: ["Éclaireur", "court terme"],
    mt: ["Champion", "moyen terme"],
    lt: ["Titan", "long terme"],
  };
  /* Une quête prend l'horizon du premier boss qu'elle fait tomber, sinon celui de sa taille */
  function horizon(n) {
    if (n.k === "b") return n.h || "ct";
    const vu = new Set();
    let f = [n.id];
    while (f.length) {
      const g = [],
        h = [];
      for (const id of f)
        for (const s of succ(id))
          if (!vu.has(s.id)) {
            vu.add(s.id);
            s.k === "b" ? h.push(s.h || "ct") : g.push(s.id);
          }
      if (h.length) return ["ct", "mt", "lt"].find((x) => h.includes(x));
      f = g;
    }
    return { r: "ct", c: "mt", p: "lt" }[n.s || "r"];
  }

  /* ---------- Questions et avancement ---------- */
  const MODELES = {
    r: [
      ["As-tu commencé ?", "Pose le premier geste, cinq minutes suffisent."],
      ["Est-ce terminé, vraiment terminé ?", "Écris ce qui manque, et fais-le maintenant."],
      ["Pourrais-tu le montrer à quelqu’un ?", "Si tu hésites, c’est qu’il reste un détail."],
    ],
    c: [
      ["As-tu tout ce qu’il faut sous la main ?", "Liste ce qui manque avant de commencer."],
      ["Le plus gros est-il derrière toi ?", "Coupe-le en deux et fais la première moitié."],
      ["Est-ce terminé, vraiment terminé ?", "Écris ce qui manque, et fais-le maintenant."],
      ["Quelqu’un d’autre que toi l’a-t-il vu ?", "Montre-le à une personne de confiance."],
    ],
    p: [
      ["Sais-tu à quoi ressemble la fin ?", "Décris le résultat en une phrase."],
      ["La première étape est-elle livrée ?", "Choisis la plus petite étape utile."],
      ["Quelqu’un s’en sert-il déjà ?", "Trouve un premier utilisateur, un seul."],
      ["As-tu corrigé ce qui le gênait ?", "Demande-lui ce qui l’a agacé."],
      ["Reste-t-il zéro tâche ouverte ?", "Reprends la liste, ligne par ligne."],
    ],
  };
  /* Dans la note d'une quête, une ligne qui commence par « ? » devient une question de son gardien */
  const perso = (n) =>
    String(n.note || "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => /^\?/.test(l))
      .map((l) => [l.replace(/^\?\s*/, "").slice(0, 160), "Reviens quand tu pourras répondre oui."])
      .filter((x) => x[0]);
  const questions = (n) => {
    const p = perso(n);
    return p.length ? p : QG[n.id]?.length ? QG[n.id] : MODELES[n.k === "b" ? "p" : n.s || "r"];
  };
  const ok = (n) => new Set(n.gq || []);
  const validees = (n) => {
    const v = ok(n);
    return questions(n).filter((q) => v.has(clef(q[0]))).length;
  };
  const pct = (n) => (fait(n) ? 100 : Math.round((validees(n) / questions(n).length) * 100));
  /* Garde une réponse sans repeindre toute la page derrière l'arène */
  async function garder(id, q) {
    const n = S.Q[id];
    if (!n) return;
    const v = new Set(n.gq || []);
    if (v.has(clef(q))) return;
    v.add(clef(q));
    const avant = n,
      data = Object.assign({}, n, { gq: [...v] });
    S.Q[id] = data;
    try {
      await store.doc("quetes/" + id).set(data);
    } catch {
      if (S.Q[id] === data) S.Q[id] = avant;
      dire("journal", "La réponse n’a pas pu être enregistrée. Vérifie ta connexion.");
    }
  }
  async function noterCombat(id, part) {
    const c = CB[id] || { n: 0, max: 0 },
      d = { n: c.n + 1, max: Math.max(c.max, Math.round(part)), le: new Date().toISOString() };
    CB[id] = d;
    try {
      await store.doc("combats/" + id).set(d);
    } catch {}
  }
  function branche() {
    store.collection("gardiens").onSnapshot((s) => {
      s.docs.forEach((x) => Object.assign(QG, x.data().q || {}));
      if (S.ok && !A.open) tout();
    });
    store.collection("combats").onSnapshot((s) => {
      s.docs.forEach((x) => {
        CB[x.id] = x.data();
      });
      if (S.ok && !A.open && S.vue === "boss") boss();
    });
  }

  /* ---------- L'arène ---------- */
  const A = document.createElement("dialog");
  A.id = "arene";
  A.className = "arene";
  A.setAttribute("aria-labelledby", "ar-nom");
  A.innerHTML = `<div class="ar" id="ar">
    <div class="ar-sc" id="ar-sc" aria-hidden="true"><img class="ar-fond" id="ar-fond" alt=""><i class="ar-voile"></i><canvas class="ar-sol" id="ar-sol"></canvas>
      <div class="ar-p moi" id="ar-moi"><i class="om"></i><div class="ch" id="ar-ch"></div></div>
      <div class="ar-p lui" id="ar-lui"><svg class="aura" id="ar-aura" viewBox="0 0 400 400"></svg><i class="om"></i><img class="cr" id="ar-cr" alt=""><i class="pl"></i></div>
      <canvas class="ar-fx" id="ar-fx"></canvas><div class="ar-nb" id="ar-nb"></div><div class="ar-co" id="ar-co" aria-hidden="true"></div><i class="ar-ec" id="ar-ec"></i></div>
    <header class="ar-h">
      <div class="uf uf-m"><span class="uf-i"><img src="/coulisses/boussole/images/core.webp" alt=""></span><div><b>Cheikh</b><small id="uf-mn"></small><div class="pv" id="pv-m"><i></i><u></u><span></span></div></div></div>
      <div class="ar-t" id="ar-t" role="status"></div>
      <div class="uf uf-l"><div><b id="ar-nom"></b><small id="uf-ln"></small><div class="pv lui" id="pv-l"><i></i><u></u><span></span></div></div><span class="uf-i" id="uf-li"></span></div>
    </header>
    <button class="ar-x" type="button" id="ar-x" aria-label="Échap Quitter l’arène"><kbd>Échap</kbd> Quitter</button>
    <section class="ar-b"><div class="ar-d" id="ar-d" aria-live="polite"><span id="ar-qui"></span><p id="ar-txt"></p><small id="ar-j"></small></div><div class="ar-a" id="ar-a"></div></section></div>`;
  document.body.appendChild(A);
  const E = Object.fromEntries(
    [
      "ar",
      "ar-sc",
      "ar-fond",
      "ar-sol",
      "ar-moi",
      "ar-ch",
      "ar-lui",
      "ar-aura",
      "ar-cr",
      "ar-fx",
      "ar-nb",
      "ar-ec",
      "ar-t",
      "ar-co",
      "ar-nom",
      "uf-mn",
      "uf-ln",
      "uf-li",
      "pv-m",
      "pv-l",
      "ar-qui",
      "ar-txt",
      "ar-j",
      "ar-a",
    ].map((k) => [k, A.querySelector("#" + k)]),
  );
  let C = null,
    jeton = 0;

  /* Poses de Cheikh : 0 garde, 1 ruée, 2 direct, 3 uppercut, 4 talon, 5 double paume, 6 blocage, 7 touché, 8 genou, 9 victoire, 10 charge, 11 K.-O. */
  const pose = (p) => {
    const s = E["ar-ch"].style;
    s.setProperty("--px", p % 4);
    s.setProperty("--py", (p / 4) | 0);
  };
  const centre = (e, fx = 0.5, fy = 0.5) => {
    const a = e.getBoundingClientRect(),
      b = E["ar-sc"].getBoundingClientRect();
    return [a.left - b.left + a.width * fx, a.top - b.top + a.height * fy];
  };

  /* ---------- Effets : traces de circuit, tranchants, éclats ---------- */
  const FX = { l: [], r: 0, t: 0 };
  function boucle(t) {
    FX.r = 0;
    const cv = E["ar-fx"],
      w = cv.clientWidth,
      h = cv.clientHeight,
      c = ONDE.toile(cv, w, h),
      dt = Math.min(0.05, (t - FX.t) / 1000 || 0.016);
    FX.t = t;
    FX.l = FX.l.filter((a) => {
      a.t += dt;
      if (a.t < 0) return true;
      a.f(c, Math.min(1, a.t / a.d), dt);
      return a.t < a.d;
    });
    c.globalAlpha = 1;
    if (FX.l.length && A.open) FX.r = requestAnimationFrame(boucle);
    else c.clearRect(0, 0, w, h);
  }
  const joue = (d, f, delai = 0) => {
    if (RM()) return;
    FX.l.push({ t: -delai, d, f });
    if (!FX.r) {
      FX.t = performance.now();
      FX.r = requestAnimationFrame(boucle);
    }
  };
  const chemin = (a, b, o) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1] + o,
      s = Math.sign(dx),
      k = Math.min(Math.abs(dy), Math.abs(dx) * 0.5),
      m = a[0] + (dx - s * k) * 0.45;
    return [a, [m, a[1]], [m + s * k, a[1] + Math.sign(dy) * k], [b[0], a[1] + Math.sign(dy) * k]];
  };
  function traces(a, b, col, n, ep = 3) {
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2,
        p = chemin([a[0], a[1] + o * 7], b, o * 15),
        L = ONDE.longueur(p);
      joue(
        0.52,
        (c, t) => {
          const e = t * 1.5,
            q = ONDE.coupe(p, L * Math.max(0, e - 0.55), L * Math.min(1, e));
          c.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
          if (q.length > 1) {
            ONDE.trait(c, q, col, ep);
            ONDE.rond(c, q[q.length - 1], ep + 2.5, "#fff6de", col, 2.4);
          }
        },
        i * 0.035,
      );
    }
  }
  function eclats(x, y, col, n, v = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3,
        s = (120 + Math.random() * 330) * v;
      let vx = Math.cos(a) * s,
        vy = Math.sin(a) * s - 120,
        X = x,
        Y = y;
      const r = 2 + Math.random() * 4,
        k = Math.random() > 0.5;
      joue(0.5 + Math.random() * 0.45, (c, t, dt) => {
        X += vx * dt;
        Y += vy * dt;
        vy += 620 * dt;
        c.globalAlpha = 1 - t * t;
        if (k) ONDE.rond(c, [X, Y], r, col);
        else {
          c.fillStyle = col;
          c.save();
          c.translate(X, Y);
          c.rotate(t * 7);
          c.fillRect(-r, -r, r * 2, r * 2);
          c.restore();
        }
      });
    }
  }
  const onde = (x, y, col, R = 150, d = 0.5) =>
    joue(d, (c, t) => {
      const r = R * (1 - (1 - t) ** 3);
      c.globalAlpha = 1 - t;
      c.strokeStyle = col;
      c.lineWidth = 10 * (1 - t) + 1;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
      c.stroke();
    });
  const tranche = (x, y, s, col, R = 130) =>
    joue(0.3, (c, t) => {
      c.globalAlpha = 1 - t * 0.7;
      c.strokeStyle = col;
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        c.lineWidth = (14 - i * 5) * (1 - t);
        c.beginPath();
        const a = (s > 0 ? -1.9 : 5.05) + t * 2.6 * s;
        c.arc(x - s * 30, y, R - i * 13, a - 1.1, a, false);
        c.stroke();
      }
    });
  function raz(col, sens, d = 0.75) {
    /* La déferlante : quatorze traces balaient l'arène */
    const w = E["ar-sc"].clientWidth,
      h = E["ar-sc"].clientHeight;
    for (let i = 0; i < 14; i++) {
      const y = h * (0.12 + i * 0.052),
        m = (i % 2 ? 1 : -1) * (14 + i * 3),
        P = [
          [-20, y],
          [w * 0.3, y],
          [w * 0.3 + Math.abs(m), y + m],
          [w * 0.66, y + m],
          [w * 0.66 + Math.abs(m), y],
          [w + 20, y],
        ],
        p = sens > 0 ? P : P.reverse(),
        L = ONDE.longueur(p);
      joue(
        d,
        (c, t) => {
          const e = t * 1.7;
          c.globalAlpha = 1;
          const q = ONDE.coupe(p, L * Math.max(0, e - 0.7), L * Math.min(1, e));
          if (q.length > 1) ONDE.trait(c, q, i % 4 === 1 ? "#efe3cb" : col, 5);
        },
        i * 0.018,
      );
    }
  }
  const secoue = (f) => {
    if (G && !RM())
      G.fromTo(
        E["ar-sc"],
        { x: -f, y: f * 0.5 },
        {
          x: 0,
          y: 0,
          duration: 0.45,
          ease: `elastic.out(1.4,.22)`,
          overwrite: true,
          clearProps: "transform",
        },
      );
  };
  const eclair = (col, d = 0.3) => {
    if (G && !RM())
      G.fromTo(
        E["ar-ec"],
        { opacity: 0.75, background: col },
        { opacity: 0, duration: d, ease: "power2.out", overwrite: true },
      );
  };
  function nombre(e, t, cl) {
    const [x, y] = centre(e, e === E["ar-moi"] ? 0.42 : 0.5, 0.24),
      s = document.createElement("span");
    s.className = cl;
    s.textContent = t;
    s.style.left = x + "px";
    s.style.top = y + "px";
    E["ar-nb"].appendChild(s);
    if (G && !RM())
      G.timeline({ onComplete: () => s.remove() })
        .fromTo(
          s,
          { y: 20, scale: 1.9, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2)" },
        )
        .to(s, { y: -58, opacity: 0, duration: 0.6, ease: "power2.in" }, 0.55);
    else setTimeout(() => s.remove(), 900);
  }

  /* ---------- Barres et textes ---------- */
  function vies() {
    const m = Math.max(0, C.pv),
      l = Math.max(0, C.pvL);
    C.dmgM = m;
    C.dmgL = l;
    [
      [E["pv-m"], m, C.maxM],
      [E["pv-l"], l, C.maxL],
    ].forEach(([e, v, max]) => {
      e.style.setProperty("--v", v);
      e.classList.toggle("bas", v < 30);
      e.querySelector("span").textContent =
        C.mode === "garde" && e === E["pv-l"]
          ? `${Math.round((v / 100) * C.qs.length)} ${pl(Math.round((v / 100) * C.qs.length), "sceau", "sceaux")}`
          : `${fmt((v / 100) * max)} / ${fmt(max)}`;
    });
  }
  let ecrit = 0;
  function dire(qui, t) {
    if (qui === "journal") {
      E["ar-j"].textContent = t;
      return;
    }
    E["ar-qui"].textContent = qui;
    const p = E["ar-txt"],
      moi = ++ecrit;
    if (RM()) {
      p.textContent = t;
      return;
    }
    /* le texte entier est là tout de suite pour les lecteurs d'écran ; seul l'affichage se déroule */
    p.innerHTML = [...t].map((c) => `<i>${esc(c)}</i>`).join("");
    p.setAttribute("aria-label", t);
    const L = [...p.children];
    let k = 0;
    const pas = () => {
      if (moi !== ecrit) return;
      for (let i = 0; i < 2 && k < L.length; i++) L[k++].className = "on";
      if (k < L.length) setTimeout(pas, 15);
    };
    pas();
  }
  const finDire = () => {
    ecrit++;
    E["ar-txt"].querySelectorAll("i:not(.on)").forEach((i) => {
      i.className = "on";
    });
  };
  const tour = (t, cl) => {
    E["ar-t"].textContent = t;
    E["ar-t"].className = "ar-t " + cl;
    E.ar.dataset.tour = cl;
  };
  function actions(h, focus) {
    E["ar-a"].innerHTML = h;
    const f =
      (focus && E["ar-a"].querySelector(focus)) ||
      E["ar-a"].querySelector("button:not([disabled])");
    if (f) CL.on ? poser(f, true) : f.focus({ preventScroll: true });
    aide();
  }
  const attend = () => {
      E["ar-a"].classList.add("fige");
      C.pris = true;
    },
    rend = () => {
      E["ar-a"].classList.remove("fige");
      C.pris = false;
    };

  /* ---------- Coups : mains nues, enchaînements très rapides, énergie de poing ----------
     r : rafale de cinq coups qui finit en uppercut · c : charge, ruée, uppercut puis talon · p, b : charge longue, double paume, déferlante */
  const deNom = (n) =>
    /^Les /.test(n)
      ? "des " + n.slice(4)
      : /^Le /.test(n)
        ? "du " + n.slice(3)
        : /^La /.test(n)
          ? "de la " + n.slice(3)
          : /^L[’']/.test(n)
            ? "de l’" + n.slice(2)
            : "de " + n;
  const COUPS = { r: "Rafale", c: "Ruée et uppercut", p: "Double paume", b: "Double paume" };
  const TON = { r: "#eab04c", c: "#e2623a", p: "#7fc3cf", b: "#7fc3cf" };
  function remanence() {
    /* image de vitesse : la pose reste une fraction de seconde derrière lui */
    if (!G || RM()) return;
    const m = E["ar-moi"],
      r = document.createElement("div");
    r.className = "ch rem";
    r.style.cssText = E["ar-ch"].style.cssText;
    const f = document.createElement("div");
    f.className = "ar-p moi fant";
    f.style.transform = m.style.transform;
    f.appendChild(r);
    m.before(f);
    G.fromTo(
      f,
      { opacity: 0.6 },
      { opacity: 0, duration: 0.26, ease: "power1.out", onComplete: () => f.remove() },
    );
  }
  const va = (x, d, ease, y = 0) =>
    new Promise((r) => {
      if (!G || RM()) {
        r();
        return;
      }
      G.to(E["ar-moi"], { x, y, duration: d, ease, overwrite: true, onComplete: r });
      setTimeout(r, d * 1000 + 400);
    });
  function impact(fx, fy, col, f) {
    const [x, y] = centre(E["ar-cr"], fx, fy);
    eclats(x, y, col, Math.round(9 * f), 0.7 + f * 0.2);
    onde(x, y, "#fff1cf", 70 + 55 * f, 0.3 + f * 0.06);
    touche(E["ar-lui"], 0.4 + f * 0.3);
    secoue(3 + f * 4);
    if (f > 2.1) son("mal", { t: 0.05, v: 0.75 });
  }
  function combo(n) {
    const e = E["ar-co"];
    e.innerHTML = n ? `<b>${n}</b> ${pl(n, "coup", "coups")}` : "";
    e.classList.toggle("on", !!n);
    if (n && G && !RM())
      G.fromTo(
        e.firstChild,
        { scale: 1.7 },
        { scale: 1, duration: 0.16, ease: "power3.out", overwrite: true },
      );
  }
  async function charge(col, d) {
    pose(10);
    son("charge");
    const M = E["ar-moi"];
    M.classList.add("plein");
    M.style.setProperty("--c", col);
    const [x, y] = centre(E["ar-ch"], 0.41, 0.68);
    onde(x, y, col, 170, 0.55);
    eclats(x, y, col, 16, 0.55);
    await dors(d * 0.5);
    onde(x, y, "#fff1cf", 120, 0.4);
    await dors(d * 0.5);
    M.classList.remove("plein");
  }
  async function frappe(type, part, txt) {
    const M = E["ar-moi"],
      L = E["ar-lui"],
      c = C,
      col = TON[type] || TON.r,
      loin = Math.max(
        30,
        L.getBoundingClientRect().left +
          L.offsetWidth * 0.34 -
          M.getBoundingClientRect().left -
          M.offsetWidth * 0.74,
      ),
      ote = (f) => {
        c.pvL -= part * f;
        vies();
      };
    M.style.zIndex = 3;
    if (type === "p" || type === "b") {
      await charge(col, 720);
      if (C !== c) return;
      pose(5);
      son("sort");
      va(-14, 0.1, "power3.out");
      const a = centre(E["ar-ch"], 0.76, 0.43),
        b = centre(E["ar-cr"], 0.4, 0.45);
      traces(a, b, col, 9, 4);
      raz(col, 1, 0.6);
      await dors(300);
      if (C !== c) return;
      son("ko");
      for (let i = 0; i < 3; i++) {
        impact(0.3 + i * 0.16, 0.32 + (i % 2) * 0.22, i % 2 ? "#efe3cb" : col, 2.2 + i * 0.4);
        ote(i === 2 ? 0.5 : 0.25);
        await dors(90);
      }
      eclair("rgb(255 236 196)", 0.3);
      combo(3);
      if (txt) nombre(L, txt, "moi");
      await dors(300);
    } else if (type === "c") {
      await charge(col, 420);
      if (C !== c) return;
      pose(1);
      son("elan");
      const t = va(loin, 0.15, "power4.in");
      for (let i = 0; i < 3; i++) {
        remanence(col);
        await dors(42);
      }
      await t;
      if (C !== c) return;
      pose(3);
      son("lourd");
      va(loin + 12, 0.16, "power2.out", -M.offsetHeight * 0.1);
      tranche(...centre(E["ar-cr"], 0.35, 0.5), 1, "#ffe2a0", 165);
      impact(0.38, 0.4, col, 2.4);
      ote(0.45);
      combo(1);
      await dors(210);
      if (C !== c) return;
      remanence(col);
      pose(4);
      son("ko");
      va(loin + 4, 0.14, "power2.in", 0);
      await dors(70);
      impact(0.45, 0.3, "#eab04c", 3.4);
      eclair("rgb(255 226 160)", 0.22);
      ote(0.55);
      combo(2);
      if (txt) nombre(L, txt, "moi");
      await dors(300);
    } else {
      pose(1);
      son("elan");
      const t = va(loin, 0.13, "power4.in");
      for (let i = 0; i < 3; i++) {
        remanence(col);
        await dors(36);
      }
      await t;
      if (C !== c) return;
      /* cinq coups en moins d'une demi-seconde : la garde, le poing et le talon alternent */
      for (let i = 0; i < 5; i++) {
        if (C !== c) return;
        pose([2, 0, 2, 4, 2][i]);
        son("combo");
        va(loin + (i % 2 ? 0 : 12), 0.05, "none");
        impact(
          0.28 + ((i * 37) % 30) / 100,
          0.26 + ((i * 53) % 40) / 100,
          i % 2 ? "#efe3cb" : col,
          0.9,
        );
        ote(0.12);
        combo(i + 1);
        if (i % 2 === 0) remanence(col);
        await dors(78);
      }
      pose(3);
      son("lourd");
      va(loin + 8, 0.14, "power2.out", -M.offsetHeight * 0.08);
      tranche(...centre(E["ar-cr"], 0.36, 0.5), 1, "#ffe2a0", 140);
      impact(0.4, 0.36, col, 2.2);
      ote(0.4);
      combo(6);
      if (txt) nombre(L, txt, "moi");
      await dors(270);
    }
    if (C !== c) return;
    pose(1);
    await va(0, 0.2, "power2.inOut");
    if (G) G.set(M, { clearProps: "transform" });
    M.style.zIndex = "";
    pose(0);
    await dors(140);
    combo(0);
  }
  function touche(e, s) {
    e.classList.remove("hit");
    void e.offsetWidth;
    e.classList.add("hit");
    if (G && !RM())
      G.fromTo(
        e.querySelector(".cr,.ch"),
        { x: 26 * s, rotation: 3 * s },
        {
          x: 0,
          rotation: 0,
          duration: 0.5,
          ease: "elastic.out(1,.4)",
          overwrite: true,
          clearProps: "transform",
        },
      );
    setTimeout(() => e.classList.remove("hit"), Math.abs(s) < 0.8 ? 45 : 150);
  }
  async function riposte(part, txt, fort) {
    /* Le boss attaque */
    const L = E["ar-lui"],
      M = E["ar-moi"],
      anim = G && !RM();
    son("menace");
    if (anim)
      await new Promise((r) => {
        G.timeline({ onComplete: r })
          .to(L, { x: 26, scale: 1.04, duration: fort ? 0.38 : 0.2, ease: "power2.out" })
          .to(L, {
            x: -Math.min(90, L.offsetWidth * 0.25),
            scale: fort ? 1.12 : 1.02,
            duration: 0.13,
            ease: "power4.in",
          });
        setTimeout(r, 900);
      });
    const a = centre(E["ar-cr"], 0.15, 0.4),
      b = centre(E["ar-ch"], 0.42, 0.5);
    if (fort) {
      raz("#d4552f", -1);
      await dors(330);
    } else {
      traces(a, b, "#e2623a", C.h === "lt" ? 7 : C.h === "mt" ? 5 : 3, 3);
      await dors(300);
    }
    pose(fort ? 11 : 7);
    son(fort ? "ko" : "touche");
    eclats(b[0], b[1], "#e2623a", fort ? 46 : 20, fort ? 1.5 : 1);
    onde(b[0], b[1], "#e2623a", fort ? 260 : 150);
    secoue(fort ? 22 : 10);
    eclair(fort ? "rgb(212 85 47)" : "rgb(212 85 47 / .7)", fort ? 0.6 : 0.3);
    touche(M, -1);
    C.pv = Math.max(0, C.pv - part);
    vies();
    if (txt) nombre(M, txt, "lui");
    await dors(320);
    if (anim)
      G.to(L, { x: 0, scale: 1, duration: 0.35, ease: "power2.out", clearProps: "transform" });
    await dors(260);
    if (C.pv > 0 && !fort) pose(0);
  }
  async function parade(txt = "Paré") {
    pose(6);
    son("parade");
    const a = centre(E["ar-cr"], 0.15, 0.4),
      b = centre(E["ar-ch"], 0.62, 0.4);
    traces(a, b, "#e2623a", 3, 2.6);
    await dors(300);
    onde(b[0], b[1], "#7fa9b4", 120);
    eclats(b[0], b[1], "#efe3cb", 14, 0.8);
    nombre(E["ar-moi"], txt, "par");
    await dors(330);
    pose(0);
  }

  /* ---------- Ouverture ---------- */
  const AURA = { ct: 1, mt: 2, lt: 3 };
  function aura(h, col) {
    const n = AURA[h],
      oct = (r) =>
        Array.from({ length: 8 }, (_, i) => {
          const a = Math.PI / 8 + (i * Math.PI) / 4;
          return `${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`;
        }),
      o = (r) => "M" + oct(r).join("L") + "Z";
    let s = `<circle cx="200" cy="200" r="${h === "lt" ? 128 : h === "mt" ? 112 : 92}" fill="#e08a2c"/>`;
    for (let i = 0; i < n; i++) {
      const r = 138 + i * 22;
      s += `<g class="t${i % 2}"><path d="${o(r)}" fill="none" stroke="${i ? "#7fa9b4" : col}" stroke-width="${i ? 2 : 3}" stroke-dasharray="${i ? "40 14 4 14" : "none"}"/>${oct(
        r,
      )
        .map((p, k) =>
          (k + i) % 2
            ? ""
            : `<circle cx="${p.split(" ")[0]}" cy="${p.split(" ")[1]}" r="5" fill="#0c1628" stroke="${i ? "#7fa9b4" : col}" stroke-width="2.4"/>`,
        )
        .join("")}</g>`;
    }
    /* titan : couronne en rose des vents */
    if (h === "lt")
      s += `<g class="t1">${Array.from({ length: 16 }, (_, i) => `<path d="M200 ${i % 2 ? 4 : -6}l${i % 2 ? 4 : 7} 26h-${i % 2 ? 8 : 14}z" fill="${i % 2 ? "#7fa9b4" : "#eab04c"}" transform="rotate(${i * 22.5} 200 200)"/>`).join("")}</g>`;
    return s;
  }
  function ouvrir(n, mode) {
    const g = GARDES[n.d] || GARDES.entre,
      h = horizon(n),
      k = CARRURE[h],
      lv = niv(xpTot(), 150).l;
    jeton++;
    C = {
      mode,
      id: n.id,
      g,
      h,
      dom: n.d,
      pv: 100,
      pvL: 100,
      maxM: 1000 + (lv - 1) * 200,
      maxL: mode === "boss" ? Math.max(1000, xpDe(n) * 10) : 100,
      j: jeton,
      actes: 0,
      fini: false,
    };
    E.ar.dataset.h = h;
    E.ar.dataset.mode = mode;
    E.ar.className = "ar";
    E["ar-fond"].src = `/coulisses/boussole/images/hd/${n.d}.webp`;
    E["ar-cr"].src = `/coulisses/boussole/images/jeu/${n.d}.webp`;
    E["ar-aura"].innerHTML = aura(h, "#eab04c");
    E["ar-nom"].textContent = mode === "boss" ? n.t : g.nom;
    E["uf-ln"].textContent =
      mode === "boss" ? `${g.nom}, ${k[0].toLowerCase()} · ${k[1]}` : `${k[0]}, ${g.de}`;
    E["uf-mn"].textContent = `Niveau ${lv}, ${rangDe(lv).toLowerCase()}`;
    E["uf-li"].innerHTML = `<img src="/coulisses/boussole/images/${n.d}.webp" alt="">`;
    E["ar-moi"].className = "ar-p moi";
    E["ar-lui"].className = "ar-p lui";
    E["ar-nb"].innerHTML = "";
    dire("journal", "");
    pose(0);
    if (G) G.set([E["ar-moi"], E["ar-lui"], E["ar-ch"], E["ar-cr"]], { clearProps: "all" });
    oublierPointeur();
    ouvrirDlg(A);
    sol();
    son("boss");
    if (G && !RM()) {
      G.fromTo(
        E["ar-moi"],
        { x: -160, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.5,
          ease: "power3.out",
          delay: 0.12,
          clearProps: "transform,opacity",
        },
      );
      G.fromTo(
        E["ar-lui"],
        { x: 180, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power3.out",
          delay: 0.2,
          clearProps: "transform,opacity",
        },
      );
    }
    return C;
  }
  function sol() {
    const cv = E["ar-sol"],
      w = E["ar-sc"].clientWidth,
      h = Math.round(E["ar-sc"].clientHeight * 0.36);
    if (!w) return;
    ONDE.lame(cv, w, h, {
      g: 5 + DOM.findIndex((d) => d.id === C.dom) * 7,
      y: 26,
      amp: 14,
      pas: 260,
      n: MOB() ? 3 : 6,
      gap: 13,
      fond: "#132f49",
      bord: "#5d8fa3",
      trait: "#386582",
      noeud: "#132f49",
      puce: ["#386582", "#e08a2c"],
      pil: "#1f4d66",
    });
  }
  addEventListener("resize", () => {
    if (A.open) sol();
  });

  /* ---------- Combat de boss ---------- */
  const POIDS = { r: 1, c: 2, p: 3, b: 3 },
    TAPE = { ct: 27, mt: 32, lt: 37 };
  const genre = (n) => (n.k === "b" ? "b" : n.s || "r");
  function objectifs(b) {
    const ps = pres(b);
    if (ps.length) return ps.map((p) => ({ id: p.id, t: p.t, g: genre(p), d: p.d }));
    /* Un boss sans prérequis se bat avec ses propres questions */
    return questions(b).map((q, i) => ({ q, t: q[0].replace(/\s*\?$/, ""), g: "r", d: b.d, i }));
  }
  const atteint = (o) =>
    o.q ? ok(parId(C.id)).has(clef(o.q[0])) : ((n) => !!n && fait(n))(parId(o.id));
  const avance = (o) => (o.q ? (atteint(o) ? 100 : 0) : ((n) => (n ? pct(n) : 0))(parId(o.id)));
  function combat(id) {
    const b = parId(id);
    if (!b) return;
    const c = ouvrir(b, "boss");
    c.O = objectifs(b);
    c.O.sort((x, y) => atteint(y) - atteint(x) || avance(y) - avance(x));
    const tot = c.O.reduce((s, o) => s + POIDS[o.g], 0) || 1;
    c.O.forEach((o) => {
      o.dmg = (POIDS[o.g] / tot) * 100;
    });
    const r = CB[id];
    dire(
      "journal",
      r
        ? `${r.n} ${pl(r.n, "tentative", "tentatives")}, meilleur score : ${r.max} % de ses points de vie`
        : "Premier affrontement",
    );
    vies();
    tour("En garde", "neutre");
    dire(c.g.nom, c.g.salut);
    actions("");
    const j = c.j;
    setTimeout(
      () => {
        if (C?.j === j) monTour();
      },
      RM() ? 200 : 1300,
    );
  }
  const libres = () => (C?.O || []).filter((o) => !o.use && atteint(o));
  function barre() {
    return `<ul class="ar-l">${C.O.map((o, i) => {
      const at = atteint(o),
        p = avance(o);
      return `<li><button type="button" class="sk ${o.use ? "use" : at ? "ok" : "non"}" data-at="${i}" style="--pc:${p}" ${o.use || !at ? 'aria-disabled="true"' : ""}><i class="ti ti-${o.use ? "check" : at ? { r: "bolt", c: "hammer", p: "stack-2", b: "swords" }[o.g] : "lock"}" aria-hidden="true"></i><span><b>${esc(o.t)}</b> <small>${o.use ? "Lancée" : at ? `${COUPS[o.g]}, −${fmt((o.dmg / 100) * C.maxL)}` : `${p} % atteint`}</small></span>${i < 9 ? `<kbd aria-hidden="true">${i + 1}</kbd>` : ""}</button></li>`;
    }).join("")}</ul>`;
  }
  function monTour() {
    rend();
    C.tourLui = false;
    const l = libres(),
      reste = C.O.filter((o) => !atteint(o)),
      aPoser = reste.some((o) => !o.vu);
    tour("À toi", "moi");
    if (l.length)
      dire(
        "Ton tour",
        C.actes
          ? "Choisis un autre objectif accompli pour frapper."
          : "Chaque objectif accompli est une attaque. Choisis-en un pour frapper.",
      );
    else if (!reste.length) {
      dire("Ton tour", "Tous tes objectifs ont frappé. Porte le coup final.");
    } else
      dire(
        "Ton tour",
        C.actes
          ? "Tu n’as plus d’objectif accompli à lancer."
          : "Aucun objectif accompli : tu n’as pas d’attaque. Réponds au boss, ou retire-toi.",
      );
    actions(
      `${barre()}<div class="ar-f">${!l.length && aPoser ? '<button class="btn" type="button" data-ar="subir">Répondre au boss</button>' : ""}<button class="btn${l.length ? "" : " or"}" type="button" data-ar="fin">${reste.length || l.length ? "Mettre fin au combat" : "Porter le coup final"}</button></div>`,
      l.length ? ".sk.ok" : ".btn.or",
    );
  }
  async function attaque(i) {
    const o = C?.O?.[i];
    if (!o || C.pris || C.fini) return;
    if (o.use || !atteint(o)) {
      const e = E["ar-a"].querySelector(`[data-at="${i}"]`);
      e?.animate?.(
        [0, -5, 5, -3, 0].map((x) => ({ translate: x + "px 0" })),
        { duration: 200 },
      );
      son("ferme");
      dire(
        "journal",
        o.use
          ? "Cette attaque est déjà partie."
          : `« ${o.t} » n’est pas encore accompli : pas d’attaque.`,
      );
      return;
    }
    const c = C;
    attend();
    finDire();
    o.use = true;
    c.actes++;
    dire("journal", `${COUPS[o.g]} : « ${o.t} »`);
    await frappe(o.g === "b" ? "b" : o.g, o.dmg, "−" + fmt((o.dmg / 100) * c.maxL));
    if (C !== c || !A.open) return;
    if (c.pvL <= 0.5) {
      victoire();
      return;
    }
    tourLui(o);
  }
  /* Le boss interroge de préférence sur ce qui n'est pas fini */
  function tourLui(dernierO) {
    C.tourLui = true;
    const autres = C.O.filter((o) => o !== dernierO && !o.vu),
      non = autres.filter((o) => !atteint(o)),
      oui = autres.filter((o) => atteint(o) && !o.use),
      choix = non.length && (Math.random() < 0.72 || !oui.length) ? non : oui.length ? oui : non;
    const o = choix[Math.floor(Math.random() * choix.length)];
    if (!o) {
      monTour();
      return;
    }
    o.vu = true;
    const n = o.q ? null : parId(o.id),
      at = atteint(o);
    let q = o.q || null;
    if (n && !at) {
      const v = ok(n);
      q = questions(n).find((x) => !v.has(clef(x[0]))) || null;
    }
    C.quest = { o, n, q, at };
    rend();
    tour(`Tour ${deNom(C.g.nom)}`, "lui");
    son("question");
    const intro = o.q ? "" : `« ${o.t} ». `,
      t = at
        ? `${intro}Tu dis que c’est fait. C’est vraiment terminé ?`
        : q
          ? `${intro}${q[0]}`
          : `${intro}Il ne reste qu’un prérequis. Est-ce réglé ?`;
    dire(C.g.nom, t);
    actions(
      `<div class="ar-q"><button class="rep oui" type="button" data-rep="1"><kbd>O</kbd><b>Oui, c’est fait</b><small>${at ? "Tu pares le coup" : "La réponse est gardée"}</small></button><button class="rep non" type="button" data-rep="0"><kbd>N</kbd><b>${at ? "Pas tout à fait" : "Pas encore"}</b><small>Le boss frappe</small></button></div>`,
    );
  }
  async function reponse(v) {
    if (!C || C.pris || C.fini) return;
    finDire();
    if (C.mode === "garde") return reponseGarde(v);
    if (C.bilan) return reponseFin(v);
    const c = C,
      { o, n, q, at } = c.quest;
    attend();
    c.actes++;
    if (at) {
      if (v) {
        dire(c.g.nom, "Hm. Ta garde est bonne.");
        await parade();
      } else {
        dire(c.g.nom, `Alors rouvre « ${o.t} », et finis-la.`);
        await riposte(TAPE[c.h] * 0.45, "−" + fmt(TAPE[c.h] * 0.0045 * c.maxM));
      }
    } else {
      if (v && q) {
        await garder(o.q ? c.id : o.id, q[0]);
        if (C !== c) return;
      }
      let gagne = atteint(o);
      const m = n && parId(n.id);
      if (!gagne && v && m && validees(m) >= questions(m).length && !verrou(m)) {
        cocher(m.id);
        gagne = true;
      }
      const p = avance(o);
      if (gagne) {
        dire(c.g.nom, "Celui-là est accompli. Je ne l’avais pas vu venir.");
        dire("journal", `Nouvelle attaque : « ${o.t} »`);
        await parade("Objectif accompli");
      } else {
        const d = Math.max(6, TAPE[c.h] * (1 - (p / 100) * 0.75));
        dire(
          c.g.nom,
          v
            ? m && verrou(m)
              ? `« ${o.t} » attend encore « ${pres(m).find((x) => !fait(x))?.t} ».`
              : `« ${o.t} » n’est qu’à ${p} %. Ça ne suffit pas.`
            : q
              ? q[1]
              : "Alors encaisse.",
        );
        await riposte(d, "−" + fmt((d / 100) * c.maxM));
      }
    }
    if (C !== c || !A.open) return;
    if (c.pv <= 0.5) {
      defaite(true);
      return;
    }
    monTour();
  }
  /* « Mettre fin au combat » : le boss demande si tout est atteint, et il vérifie */
  function finir() {
    if (!C || C.pris || C.fini) return;
    const reste = C.O.filter((o) => !atteint(o));
    if (!reste.length && !libres().length) {
      victoire();
      return;
    }
    C.bilan = true;
    tour(`Tour ${deNom(C.g.nom)}`, "lui");
    son("question");
    dire(
      C.g.nom,
      "Tu veux en finir ? Réponds sans mentir : tous tes objectifs sont-ils atteints ?",
    );
    actions(
      '<div class="ar-q"><button class="rep oui" type="button" data-rep="1"><kbd>O</kbd><b>Oui, tous</b><small>Tu portes le coup final</small></button><button class="rep non" type="button" data-rep="0"><kbd>N</kbd><b>Non, pas tous</b><small>Le boss porte le coup final</small></button></div>',
    );
  }
  async function reponseFin(v) {
    const c = C,
      reste = c.O.filter((o) => !atteint(o));
    c.bilan = false;
    attend();
    if (v && !reste.length) {
      dire("Cheikh", "Tout est accompli.");
      victoire();
      return;
    }
    dire(
      c.g.nom,
      v
        ? `Tu mens, et ça se voit. Il te manque « ${reste[0].t} »${reste.length > 1 ? ` et ${reste.length - 1} ${pl(reste.length - 1, "autre", "autres")}` : ""}.`
        : "Au moins, tu es honnête.",
    );
    await dors(v ? 1200 : 700);
    if (C !== c) return;
    defaite(false);
  }
  async function victoire() {
    const c = C,
      b = parId(c.id);
    if (c.fini) return;
    attend();
    c.fini = true;
    tour("Coup final", "moi");
    pose(10);
    son("charge");
    await dors(480);
    pose(5);
    son("sort");
    raz("#eab04c", 1, 0.85);
    await dors(430);
    if (C !== c) return;
    son("ko");
    const [x, y] = centre(E["ar-cr"], 0.5, 0.5);
    eclats(x, y, "#eab04c", 70, 1.7);
    eclats(x, y, "#efe3cb", 40, 1.3);
    onde(x, y, "#ffe2a0", 340, 0.8);
    secoue(20);
    eclair("rgb(255 226 160)", 0.7);
    c.pvL = 0;
    vies();
    touche(E["ar-lui"], 1);
    E["ar-lui"].classList.add("tombe");
    E.ar.classList.add("gagne");
    await dors(550);
    if (C !== c) return;
    pose(9);
    await dors(300);
    if (C !== c) return;
    son("niveau");
    tour("Boss vaincu", "moi");
    dire(c.g.nom, c.g.perd);
    noterCombat(c.id, 100);
    if (b && !fait(b) && !verrou(b)) {
      c.recolte = true;
    }
    rend();
    actions(
      `<div class="ar-r"><b class="ti-g">Victoire</b><p>« ${esc(b.t)} » est tombé. <em>+${fmt(xpDe(b))} XP</em> pour Cheikh Core.</p><div class="ar-f"><button class="btn or" type="button" data-ar="quitter">Récolter la récompense</button></div></div>`,
    );
  }
  async function defaite(ko) {
    const c = C;
    if (c.fini) return;
    c.fini = true;
    attend();
    tour("Coup final", "lui");
    if (ko) dire(c.g.nom, "Tu ne tiens plus debout.");
    await dors(ko ? 500 : 250);
    await riposte(100, ko ? "K.-O." : "Coup final", true);
    if (C !== c || !A.open) return;
    pose(8);
    c.pv = Math.min(c.pv, 0);
    vies();
    E.ar.classList.add("perdu");
    noterCombat(c.id, 100 - c.pvL);
    await dors(500);
    if (C !== c) return;
    tour("Vaincu, pas fini", "lui");
    dire(c.g.nom, c.g.repasse);
    rend();
    const reste = c.O.filter((o) => !atteint(o)),
      prio = reste
        .filter((o) => o.id && etat(parId(o.id)) === "dispo")
        .sort((x, y) => avance(y) - avance(x))[0],
      np = prio && parId(prio.id),
      v = np && ok(np),
      q = np ? questions(np).find((x) => !v.has(clef(x[0]))) : reste[0]?.q;
    actions(
      `<div class="ar-r"><b class="ti-g">Ce qu’il te manque</b><ul>${reste
        .slice(0, 4)
        .map(
          (o) =>
            `<li style="--pc:${avance(o)}"><i></i><span>${esc(o.t)}</span><small>${avance(o)} %</small></li>`,
        )
        .join(
          "",
        )}${reste.length > 4 ? `<li class="pl"><span>et ${reste.length - 4} ${pl(reste.length - 4, "autre", "autres")}</span></li>` : ""}</ul>${q ? `<p><b>Son conseil :</b> ${esc(q[1])}${np ? ` Prochaine quête : « ${esc(np.t)} ».` : ""}</p>` : ""}<div class="ar-f">${np ? `<button class="btn or" type="button" data-ar="suivre" data-id="${np.id}">Suivre cette quête</button>` : ""}<button class="btn${np ? "" : " or"}" type="button" data-ar="quitter">Quitter l’arène</button></div></div>`,
    );
  }

  /* ---------- Gardien de quête ---------- */
  function garde(id) {
    const n = parId(id);
    if (!n) return;
    const qs = questions(n),
      v = ok(n),
      c = ouvrir(n, "garde");
    c.t = n.t;
    c.qs = qs;
    c.f = qs.filter((q) => !v.has(clef(q[0])));
    c.i = 0;
    c.non = [];
    if (!c.f.length) c.f = [qs[qs.length - 1]];
    c.pvL = (c.f.length / qs.length) * 100;
    vies();
    sceaux();
    tour(n.t, "neutre");
    dire(
      c.g.nom,
      c.f.length < qs.length
        ? `Te revoilà. ${qs.length - c.f.length} ${pl(qs.length - c.f.length, "sceau est déjà brisé", "sceaux sont déjà brisés")}.`
        : c.g.salut,
    );
    actions("");
    const j = c.j;
    setTimeout(
      () => {
        if (C?.j === j) question();
      },
      RM() ? 150 : 1050,
    );
  }
  function sceaux() {
    const n = C.qs.length,
      k = Math.round((C.pvL / 100) * n);
    dire("journal", `Quête : ${C.t}`);
    E["pv-l"].style.setProperty("--n", n);
    E["pv-l"].classList.add("sc");
    E["uf-ln"].title = k;
  }
  function question() {
    rend();
    const q = C.f[C.i];
    tour(`Question ${C.i + 1} sur ${C.f.length}`, "lui");
    son("question");
    dire(C.g.nom, q[0]);
    actions(
      '<div class="ar-q"><button class="rep oui" type="button" data-rep="1"><kbd>O</kbd><b>Oui, c’est fait</b><small>Tu brises un sceau</small></button><button class="rep non" type="button" data-rep="0"><kbd>N</kbd><b>Pas encore</b><small>Il te conseille</small></button></div>',
    );
  }
  async function reponseGarde(v) {
    const c = C,
      q = c.f[c.i];
    if (!q) return;
    attend();
    c.actes++;
    if (v) {
      garder(c.id, q[0]);
      await frappe(
        c.i === c.f.length - 1 && !c.non.length ? "p" : c.i % 2 ? "c" : "r",
        100 / c.qs.length,
        "Sceau brisé",
      );
    } else {
      c.non.push(q);
      dire(c.g.nom, q[1]);
      await riposte(0, "Repoussé");
      await dors(900);
    }
    if (C !== c || !A.open) return;
    c.i++;
    if (c.i < c.f.length) question();
    else verdict();
  }
  async function verdict() {
    const c = C,
      n = parId(c.id);
    c.fini = true;
    attend();
    if (!c.non.length) {
      c.pvL = 0;
      vies();
      pose(9);
      son("acquis");
      E["ar-lui"].classList.add("cede");
      E.ar.classList.add("gagne");
      const [x, y] = centre(E["ar-cr"], 0.5, 0.5);
      eclats(x, y, "#eab04c", 40, 1.3);
      onde(x, y, "#ffe2a0", 260, 0.7);
      tour("Passage ouvert", "moi");
      dire(c.g.nom, c.g.perd);
      c.recolte = true;
      await dors(450);
      if (C !== c) return;
      rend();
      actions(
        `<div class="ar-r"><b class="ti-g">Quête acquise</b><p>« ${esc(n.t)} » <em>+${fmt(xpDe(n))} XP</em></p><div class="ar-f"><button class="btn or" type="button" data-ar="quitter">Récolter la récompense</button></div></div>`,
      );
    } else {
      pose(8);
      E.ar.classList.add("perdu");
      const p = pct(n);
      tour(`${p} % atteint`, "lui");
      dire(
        c.g.nom,
        p
          ? "Tu avances. Reviens pour les derniers sceaux."
          : "Pas aujourd’hui. Fais le premier pas, puis reviens me voir.",
      );
      await dors(300);
      if (C !== c) return;
      rend();
      actions(
        `<div class="ar-r"><b class="ti-g">Avant de revenir</b><ul>${c.non.map((q) => `<li class="cs2"><i></i><span>${esc(q[1])}</span></li>`).join("")}</ul><div class="ar-f"><button class="btn or" type="button" data-ar="quitter">Compris</button><button class="btn" type="button" data-ar="suivre" data-id="${c.id}">Suivre cette quête</button></div></div>`,
      );
    }
  }

  /* ---------- Sortie et événements ---------- */
  function fermer() {
    if (!A.open) return;
    A.close();
  }
  A.addEventListener("close", () => {
    const c = C;
    C = null;
    jeton++;
    ecrit++;
    FX.l = [];
    E["pv-l"].classList.remove("sc");
    const n = c && parId(c.id);
    if (c?.recolte && n && !fait(n)) cocher(c.id);
    else if (S.ok) tout();
  });
  /* Quitter un combat engagé, c'est y mettre fin : le boss a le dernier mot */
  function partir() {
    if (!C) {
      fermer();
      return;
    }
    if (C.mode === "boss" && C.actes && !C.fini) {
      if (!C.pris && !C.bilan) finir();
      return;
    }
    if (C.fini && C.pris) return;
    fermer();
  }
  A.addEventListener("cancel", (e) => {
    e.preventDefault();
    partir();
  });
  A.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) {
      finDire();
      return;
    }
    e.stopPropagation();
    const d = t.dataset;
    if (t.id === "ar-x") {
      partir();
      return;
    }
    if (!C || C.pris) return;
    if ("at" in d) attaque(+d.at);
    else if ("rep" in d) reponse(d.rep === "1");
    else if (d.ar === "fin") finir();
    else if (d.ar === "subir") tourLui(null);
    else if (d.ar === "quitter") fermer();
    else if (d.ar === "suivre") {
      const id = d.id;
      fermer();
      if (S.suivi !== id) suivre(id);
    }
  });
  function touche2(e, k) {
    if (!C) return false;
    if (k === "Escape") {
      e.preventDefault();
      partir();
      return true;
    }
    if (/^[1-9]$/.test(k) || /^(?:Digit|Numpad)[1-9]$/.test(e.code)) {
      const i = +(e.code.match(/\d$/) || k)[0] - 1;
      if (C.mode === "boss" && !C.tourLui && !C.bilan && !C.pris) attaque(i);
      return true;
    }
    if ((k === "o" || k === "y") && E["ar-a"].querySelector("[data-rep]")) {
      reponse(true);
      return true;
    }
    if (k === "n" && E["ar-a"].querySelector("[data-rep]")) {
      reponse(false);
      return true;
    }
    if (k === "f" && C.mode === "boss" && !C.tourLui) {
      finir();
      return true;
    }
    return false;
  }
  function aide2(add) {
    if (!C) return;
    if (E["ar-a"].querySelector("[data-rep]")) {
      add("", "O", "Oui");
      add("", "N", "Non");
    } else if (C.mode === "boss" && !C.fini) {
      if (libres().length) add("", ["1", "…", "9"], "Attaquer");
      add("", "F", "Mettre fin au combat");
    }
    add("", ["←", "→"], "Choisir");
    add("", "Entrée", "Valider");
    add("", "Échap", C.mode === "boss" && C.actes && !C.fini ? "Se retirer" : "Quitter");
  }
  /* Porte d'entrée unique : une quête réveille son gardien, un boss ouvre le combat, une quête déjà acquise se rouvre */
  function tenter(id) {
    const n = parId(id);
    if (!n) return;
    if (fait(n)) {
      cocher(id);
      return;
    }
    if (n.k === "b") {
      combat(id);
      return;
    }
    if (verrou(n)) {
      cocher(id);
      return;
    }
    garde(id);
  }
  return {
    branche,
    tenter,
    combat,
    garde,
    touche: touche2,
    aide: aide2,
    pct,
    questions,
    horizon,
    GARDES,
    CARRURE,
    CB,
    get etat() {
      return (
        C && {
          pv: C.pv,
          pvL: C.pvL,
          mode: C.mode,
          fini: C.fini,
          pris: C.pris,
          h: C.h,
          tour: E["ar-t"].textContent,
          txt: E["ar-txt"].getAttribute("aria-label") || E["ar-txt"].textContent,
        }
      );
    },
  };
}
