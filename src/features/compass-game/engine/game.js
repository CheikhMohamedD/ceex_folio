import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { DOM, FILTRES, HOR, HZ, NOMS, PAGES, RANGS, SZ, ZI, rangDe } from "./data.js";
import { FX } from "./effects.js";
import { createFight } from "./fight.js";
import { GESTE } from "./gestures.js";
import { forme, papier } from "./shapes.js";
import { SON } from "./sounds.js";
import { ONDE } from "./swell.js";

/* La Boussole : l'état, les pages, l'arbre, les formulaires, le clavier et les gestes.
   `store` est la mémoire du jeu (voir store.ts), `actions` ce que le site lui ajoute. */
export function startGame(store, actions) {
  /* ---------- État et outils ---------- */
  const S = {
    Q: {},
    core: {},
    ok: false,
    lent: false,
    err: false,
    vue: "carte",
    dom: null,
    sel: null,
    filtre: "dispo",
    suivi: "",
    bs: null,
    jsel: null,
    fdom: "",
    q: "",
    undo: null,
    edit: null,
    retour: "carte",
    flash: null,
  };
  const V = { x: 0, y: 0, k: 1 };
  const $ = (id) => document.getElementById(id);
  const esc = (t) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const G = gsap,
    RM = () =>
      document.documentElement.hasAttribute("data-reduce-motion") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOB = () => matchMedia("(max-width:900px)").matches;
  const domOf = (id) => DOM.find((d) => d.id === id);
  const tous = () => Object.entries(S.Q).map(([id, d]) => Object.assign({ id }, d));
  const parId = (id) => (S.Q[id] ? Object.assign({ id }, S.Q[id]) : null);
  const fait = (n) => !!n.fait;
  const pres = (n) => (Array.isArray(n.pre) ? n.pre : []).map(parId).filter(Boolean);
  const verrou = (n) => pres(n).some((p) => !fait(p));
  const etat = (n) => (fait(n) ? "fait" : verrou(n) ? "verrou" : "dispo");
  const xpDe = (n) =>
    n.xp != null && n.xp !== "" && Number.isFinite(+n.xp)
      ? +n.xp
      : n.k === "b"
        ? HZ[n.h || "ct"][2]
        : SZ[n.s || "r"][1];
  const dans = (n, d) => n.d === d || (Array.isArray(n.aussi) && n.aussi.includes(d));
  const succ = (id) => tous().filter((n) => (n.pre || []).includes(id));
  const desc = (id) => {
    const out = new Set(),
      go = (x) =>
        succ(x).forEach((s) => {
          if (!out.has(s.id)) {
            out.add(s.id);
            go(s.id);
          }
        });
    go(id);
    return out;
  };
  const niv = (xp, k) => {
    const l = 1 + Math.floor(Math.sqrt(xp / k)),
      a = (l - 1) ** 2 * k,
      b = l ** 2 * k;
    return { l, a, b, p: (xp - a) / (b - a) };
  };
  const xpDom = (d) =>
    tous()
      .filter((n) => dans(n, d) && fait(n))
      .reduce((s, n) => s + xpDe(n), 0);
  const xpTot = () =>
    tous()
      .filter(fait)
      .reduce((s, n) => s + xpDe(n), 0);
  const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
  const dateFr = (s) => {
    if (!s) return "";
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };
  const libEtat = (n) =>
    n.k === "b"
      ? { fait: "Boss vaincu", dispo: "Boss prêt", verrou: "Boss verrouillé" }[etat(n)]
      : { fait: "Acquise", dispo: "Disponible", verrou: "Verrouillée" }[etat(n)];
  const meta = (n) =>
    n.k === "b"
      ? `${HZ[n.h || "ct"][0]} · ${fmt(xpDe(n))} XP`
      : `${SZ[n.s || "r"][0]} · ${fmt(xpDe(n))} XP`;
  const icone = (n) => (n.k === "b" ? HZ[n.h || "ct"][3] : SZ[n.s || "r"][2]);
  const ICO = { fait: "ti-circle-check", dispo: "ti-circle-dot", verrou: "ti-lock" };
  const entame = (n) => {
    if (n.k === "b" || fait(n) || !(n.gq || []).length) return 0;
    return JEU.pct(n);
  };
  const marque = (n) =>
    `<span class="mq ${n.k === "b" ? "boss " : ""}${etat(n)}${entame(n) ? ` ent" style="--pc:${entame(n)}` : ""}" aria-hidden="true"><i class="ti ti-${icone(n)}"></i></span>`;
  const segs = (f, t) => {
    const n = Math.max(1, Math.min(t || 1, 14)),
      on = t ? Math.round((f / t) * n) : 0;
    return `<span class="segs" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i < on ? ' class="on"' : ""}></i>`).join("")}</span>`;
  };
  /* « demain », « en retard de 2 j » : une échéance se lit mieux qu'une date */
  function echeance(s) {
    if (!s) return null;
    const [y, m, d] = s.split("-").map(Number),
      a = new Date(),
      j = Math.round(
        (new Date(y, m - 1, d) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5,
      );
    return {
      tard: j < 0,
      t:
        j < -1
          ? `en retard de ${-j} j`
          : j === -1
            ? "en retard d’un jour"
            : j === 0
              ? "aujourd’hui"
              : j === 1
                ? "demain"
                : j <= 14
                  ? `dans ${j} j`
                  : dateFr(s),
    };
  }
  const ordre = (a, b) => (a.cree || "").localeCompare(b.cree || "") || a.id.localeCompare(b.id);
  const bouclier = (l, w = 38) =>
    `<span class="bouclier" style="width:${w}px;height:${Math.round(w * 1.1)}px"><svg viewBox="0 0 38 42" aria-hidden="true"><path d="M19 2 35 8v13c0 10-7 16.5-16 19C10 37.5 3 31 3 21V8z" fill="none" stroke="#efe3cb" stroke-width="2"/></svg><span>${l}</span></span>`;

  /* ---------- En-tête HUD ---------- */
  function rang() {
    const x = xpTot(),
      v = niv(x, 150),
      dispo = tous().filter((n) => n.k !== "b" && etat(n) === "dispo").length,
      prets = tous().filter((n) => n.k === "b" && etat(n) === "dispo").length;
    $("rang").innerHTML =
      `${bouclier(v.l)}<span class="xp"><span class="barre" role="img" aria-label="Niveau ${v.l}, ${fmt(x)} XP sur ${fmt(v.b)}"><i style="width:${Math.round(v.p * 100)}%"></i></span><small><em>${fmt(x)}</em> / ${fmt(v.b)} XP<span> · ${rangDe(v.l)}</span></small></span>`;
    const nd = $("n-dispo"),
      nb = $("n-boss");
    nd.hidden = !dispo;
    nd.textContent = dispo;
    nb.hidden = !prets;
    nb.textContent = prets;
    if (nd.dataset.v !== nd.textContent + nb.textContent) {
      nd.dataset.v = nd.textContent + nb.textContent;
      poserTrait(false);
    }
    const e = $("etat-db"),
      msg = S.err
        ? "Les quêtes n’ont pas pu être chargées. Recharge la page pour réessayer."
        : !S.ok && S.lent
          ? "Le chargement des quêtes prend plus de temps que prévu."
          : "";
    e.hidden = !msg;
    e.textContent = msg;
  }
  function poserTrait(anime) {
    const a = document.querySelector(".vues a[aria-current]"),
      t = $("trait");
    if (!a) return;
    const pos = { x: a.offsetLeft, width: a.offsetWidth };
    if (G)
      G.to(t, { ...pos, duration: anime && !RM() ? 0.4 : 0, ease: "power3.out", overwrite: true });
    else {
      t.style.transform = `translateX(${pos.x}px)`;
      t.style.width = pos.width + "px";
    }
  }
  /* Le trait doré glisse sous l'onglet choisi, dès le clic */
  function onglet(vue, vite) {
    document
      .querySelectorAll(".vues a")
      .forEach((a) =>
        a.dataset.vue === vue
          ? a.setAttribute("aria-current", "page")
          : a.removeAttribute("aria-current"),
      );
    poserTrait(!vite);
    aide();
  }
  let ecritures = 0;
  function sauve() {
    const e = $("sauve");
    e.className = "sauve" + (!navigator.onLine ? " off" : ecritures ? " actif" : "");
    e.innerHTML = `<i class="los"></i>${!navigator.onLine ? "Hors ligne" : ecritures ? "Sauvegarde" : S.ok ? "Partie sauvegardée" : "Chargement"}`;
  }
  /* Le réseau part et revient : on le dit tout de suite. Au retour, la dernière modification
     refusée repart d'elle-même ; sinon, on relit la partie. */
  addEventListener("offline", () => {
    sauve();
    toast("Hors ligne : tu peux lire ta partie, pas l’enregistrer.", null, 8000);
  });
  addEventListener("online", () => {
    sauve();
    const r = S.refaire;
    S.refaire = null;
    if (r) ecrire(r.id, r.data, `Connexion revenue. ${r.msg}`);
    else {
      toast("Connexion revenue.");
      store.sync().catch(() => {});
    }
  });

  /* ---------- Carte : affiche + orrery + bento ---------- */
  let orr = null;
  const domsFx = () =>
    DOM.map((d, i) => {
      const m = tous().filter((n) => dans(n, d.id)),
        f = m.filter(fait).length,
        dd = m.filter((n) => etat(n) === "dispo").length;
      return {
        id: d.id,
        n: esc(d.n),
        num: String(i + 1).padStart(2, "0"),
        img: `/coulisses/boussole/images/${d.id}.webp`,
        brume: S.ok && !m.length,
        stat: !S.ok
          ? "…"
          : m.length
            ? `${f}/${m.length}${dd ? ` · ${dd} dispo` : ""}`
            : "à explorer",
      };
    });
  const coeurFx = () => {
    const x = xpTot(),
      v = niv(x, 150);
    return { t: "Cheikh Core", stat: `niveau ${v.l} · ${fmt(x)} XP` };
  };
  function carte() {
    const ns = tous(),
      dispo = ns.filter((n) => etat(n) === "dispo");
    $("go-dispo-t").textContent = S.ok
      ? `${dispo.length} disponible${dispo.length > 1 ? "s" : ""}`
      : "Quêtes disponibles";
    if (!orr && FX.gl) {
      orr = FX.affiche($("scene"), domsFx(), {
        coeur: "/coulisses/boussole/images/hd/core.webp",
        coeurInfo: coeurFx(),
        survol: verrouiller,
        choix: (id, p, r) => {
          S.retour = ici();
          history.pushState(null, "", "#d-" + id);
          ouvrirArbre(id, null, p ? { x: r.left + p.x, y: r.top + p.y } : null);
        },
      });
      if (orr) $("repli").hidden = true;
    } else if (orr) orr.rafraichir(domsFx(), coeurFx());
    boussole();
    capDispo();
    suivie();
    bandeau();
    paquet();
    possibles();
    vague();
    fluxGo();
  }
  /* ---------- Carte : un carrousel de trois volets plein écran ----------
   Racines (la carte), Identité (une carte à jouer par domaine), Possibles (quoi faire maintenant). Rien ne défile sous l'écran :
   la caméra se déplace. Le bandeau (chiffres, à faire maintenant) reste en place au-dessus des volets 2 et 3. */
  const VOLETS = ["carte", "identite", "possibles"],
    VL = { i: 0, p: 0, tl: null },
    PAQ = { i: 6, pos: 6, tw: null, mvt: false };
  const voletPose = () =>
    document.querySelectorAll(".volet").forEach((v, k) => {
      const on = k === VL.i;
      v.classList.toggle("loin", !on);
      v.inert = !on;
    });
  function voletPeindre() {
    const p = VL.p,
      q = Math.max(0, Math.min(1, p));
    $("piste-v").style.transform = `translate3d(${(-p * 100).toFixed(3)}%,0,0)`;
    $("hudc").style.setProperty("--h", q.toFixed(3));
    $("vfond").style.opacity = q.toFixed(3);
    $("rail").style.setProperty("--p", p.toFixed(3));
    $("hudx").dataset.vue = S.vue;
    $("hudx").style.setProperty("--d", S.vue === "carte" ? q.toFixed(2) : 1);
    orr?.progres(q * 0.7);
    camera();
    if (p < 0.98) fluxGo();
  }
  function volet(i, dur) {
    i = Math.max(0, Math.min(2, i));
    const change = i !== VL.i;
    VL.i = i;
    VL.tl?.kill();
    VL.tl = null;
    document.querySelectorAll(".volet").forEach((v) => {
      v.classList.remove("loin");
      v.inert = v !== document.querySelectorAll(".volet")[i];
    });
    $("hudc").inert = !i;
    document
      .querySelectorAll("#rail button")
      .forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    if (S.vue === "carte" && !location.hash.startsWith("#d-"))
      history.replaceState(null, "", "#" + VOLETS[i]);
    if (i) fondVolet();
    if (S.vue === "carte") ambiance();
    if (change) {
      son("page");
      compteurs();
    }
    if (!G || RM() || dur === 0) {
      VL.p = i;
      voletPeindre();
      voletPose();
    } else {
      const moi = (VL.tl = G.to(VL, {
        p: i,
        duration: dur || 0.62,
        ease: "power3.out",
        onUpdate: voletPeindre,
        onComplete: () => {
          if (VL.tl === moi) {
            VL.tl = null;
            voletPose();
          }
        },
      }));
      if (change) voletEntre(i);
    }
    aide();
  }
  function voletEntre(i) {
    if (i === 1) {
      apparait("#fl-g", { x: -60 }, 0, 0.26, 0.4);
      apparait("#fl-d", { x: 60 }, 0, 0.26, 0.4);
    } else if (i === 2) {
      apparait("#v-lire,#v-faire,#v-boss,#v-niv", { y: 34 }, 0.06, 0.1, 0.42);
      const b = $("v-boss");
      b.classList.remove("monte");
      void b.offsetWidth;
      b.classList.add("monte");
    }
  }
  /* Fond du volet : l'illustration du domaine choisi, très en retrait */
  let fondV = "";
  function fondVolet() {
    const d = DOM[PAQ.i].id;
    if (fondV === d) return;
    fondV = d;
    const box = $("vfond"),
      v = [...box.children],
      im = new Image();
    im.alt = "";
    im.src = `/coulisses/boussole/images/hd/${d}.webp`;
    box.appendChild(im);
    if (G && !RM())
      G.fromTo(
        im,
        { opacity: 0 },
        { opacity: 1, duration: 0.5, onComplete: () => v.forEach((x) => x.remove()) },
      );
    else v.forEach((x) => x.remove());
  }

  /* Bandeau commun */
  function bandeau() {
    const ns = tous(),
      dispo = ns.filter((n) => etat(n) === "dispo").length,
      n = S.ok ? suiviQ() : null,
      d = n && domOf(n.d),
      e = n && echeance(n.quand);
    const st = [
      [fmt(xpTot()), "XP gagnés"],
      [ns.filter((x) => x.k !== "b" && fait(x)).length, "quêtes acquises"],
      [ns.filter((x) => x.k === "b" && fait(x)).length, "boss vaincus"],
      [dispo, "disponibles"],
    ];
    $("hudc").innerHTML =
      `<dl class="st">${st.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join("")}</dl><div class="mt"${n ? ` data-q="${n.id}"` : ""}>${!S.ok ? "<p>Chargement…</p>" : !n ? "<p>Rien à faire pour l’instant. Appuie sur N pour écrire une quête.</p>" : `<span class="mq dispo" aria-hidden="true"><i class="ti ti-${d?.i || "point"}"></i></span><div class="mt-t"><span>À faire maintenant</span><b>${esc(n.t)}</b><small>${e ? `${e.tard ? `<em>${e.t}</em>` : e.t}, ` : ""}${esc(d?.n || "")}, +${fmt(xpDe(n))} XP</small></div><div class="mt-a"><button class="vers" type="button" data-ouvre="${n.id}" data-dom="${n.d}">Voir l’arbre</button>${etat(n) === "dispo" ? `<button class="acq" type="button" data-coche="${n.id}">Acquérir</button>` : ""}</div>`}</div>`;
  }

  /* Volet 2 : le paquet de domaines. La carte du milieu est jouable, les voisines attendent leur tour. */
  function paquet() {
    const ns = tous();
    $("domaines").innerHTML = DOM.map((d, i) => {
      const m = ns.filter((n) => dans(n, d.id)),
        f = m.filter(fait).length,
        dd = m.filter((n) => etat(n) === "dispo").length,
        bo = m.filter((n) => n.k === "b").length,
        x = xpDom(d.id),
        v = niv(x, 60),
        vide = S.ok && !m.length;
      return `<button class="dc c${i % 4}${vide ? " brume" : ""}" type="button" data-dom="${d.id}" data-carte="${i}" style="--m:${esc(forme(i + 3))}"><span class="dc-s"><span class="dc-im"><i class="so"></i><img src="/coulisses/boussole/images/hd/${d.id}.webp" alt="" draggable="false"></span><span class="dc-h"><em>${String(i + 1).padStart(2, "0")}</em> <strong>${esc(d.n)}</strong></span><span class="dc-d">${esc(d.s)}</span>${vide ? `<span class="dc-v"><i class="ti ti-map-search" aria-hidden="true"></i>Zone à explorer : écris ta première quête</span>` : `<span class="dc-n">${bouclier(v.l, 40)}<span><b>Niveau ${v.l}</b><small>${fmt(x)} / ${fmt(v.b)} XP</small>${segs(v.p * 14, 14)}</span></span><span class="dc-c"><span><b>${f}/${m.length}</b>acquises</span><span><b>${dd}</b>dispo</span><span><b>${bo}</b>boss</span></span>`}</span></button>`;
    }).join("");
    $("puces").innerHTML = DOM.map(
      (d, i) =>
        `<button type="button" data-carte="${i}" tabindex="-1" aria-label="${esc(d.n)}" title="${esc(d.n)}"><i class="ti ti-${d.i}" aria-hidden="true"></i></button>`,
    ).join("");
    paquetPeindre();
  }
  const ecartC = (i, pos) => {
    const n = DOM.length;
    return ((((i - pos) % n) + n * 1.5) % n) - n / 2;
  };
  function paquetPeindre() {
    const box = $("domaines"),
      W = box.firstElementChild?.offsetWidth || 340,
      etroit = MOB();
    [...box.children].forEach((e, i) => {
      const k = ecartC(i, PAQ.pos),
        a = Math.abs(k),
        s = Math.sign(k),
        x = s * W * (a < 1 ? a * (etroit ? 0.86 : 0.83) : (etroit ? 0.86 : 0.83) + (a - 1) * 0.6),
        z = 1 - Math.min(a, 4) * 0.13;
      e.style.transform = `translate(-50%,-50%) translateX(${x.toFixed(1)}px) scale(${z.toFixed(3)}) rotateY(${(-s * Math.min(a, 1) * 20).toFixed(1)}deg)`;
      e.style.zIndex = 100 - Math.round(a * 10);
      e.style.opacity = a > 4.4 ? 0 : 1;
      e.style.setProperty("--o", Math.min(0.74, a * 0.4).toFixed(2));
      const on = i === PAQ.i;
      if (e.classList.contains("on") !== on) {
        e.classList.toggle("on", on);
      }
      e.tabIndex = on ? 0 : -1;
      e.style.pointerEvents = a > 4 ? "none" : "";
    });
    [...$("puces").children].forEach((e, i) => e.setAttribute("aria-current", String(i === PAQ.i)));
  }
  function tourner(i, dur) {
    const n = DOM.length;
    i = ((i % n) + n) % n;
    const but = PAQ.pos + ecartC(i, PAQ.pos);
    if (i !== PAQ.i) son("choix");
    PAQ.i = i;
    PAQ.tw?.kill();
    if (VL.i) fondVolet();
    flancs();
    if (VL.i === 1) {
      apparait("#fl-g", { x: -18 }, 0, 0.1, 0.3);
      apparait("#fl-d", { x: 18 }, 0, 0.1, 0.3);
    }
    if (!G || RM()) {
      PAQ.pos = i;
      paquetPeindre();
    } else
      PAQ.tw = G.to(PAQ, {
        pos: but,
        duration: dur || 0.46,
        ease: "power3.out",
        onUpdate: paquetPeindre,
        onComplete: () => {
          PAQ.pos = i;
          paquetPeindre();
        },
      });
    aide();
  }

  /* Volet 3 : lire un arbre, à faire, la route des boss, la barre de niveau */
  const ROUTE = {
    ct: [
      [7, 82],
      [93, 71],
    ],
    mt: [
      [85, 51],
      [15, 41],
    ],
    lt: [
      [27, 24],
      [57, 11],
    ],
  };
  function possibles() {
    const ns = tous(),
      suite = aFaire()
        .filter((n) => n.id !== suiviQ()?.id)
        .slice(0, 5),
      x = xpTot(),
      v = niv(x, 150);
    $("v-faire").innerHTML =
      `<div class="haut"><h2>À faire maintenant</h2><a class="btn" href="#journal">Journal</a></div>${
        !S.ok
          ? "<p>Chargement…</p>"
          : suite.length
            ? `<ul>${suite
                .map((n) => {
                  const d = domOf(n.d),
                    e = echeance(n.quand);
                  return `<li data-q="${n.id}"><span class="mq" aria-hidden="true"><i class="ti ti-${d?.i || "point"}"></i></span><div><button class="t" type="button" data-ouvre="${n.id}" data-dom="${n.d}">${esc(n.t)}</button><small>${e ? `${e.tard ? `<em>${e.t}</em>` : e.t}, ` : ""}${esc(d?.n || "")}, +${fmt(xpDe(n))} XP</small></div><button class="acq" type="button" data-coche="${n.id}">Acquérir</button></li>`;
                })
                .join("")}</ul>`
            : "<p>Rien d’autre de disponible. Ouvre un domaine pour ajouter une quête.</p>"
      }`;
    const bs = ns.filter((n) => n.k === "b"),
      pb = prochainBoss(),
      vus = bs.filter(fait).length;
    const pts = HOR.flatMap((h) => {
      const l = bs
          .filter((b) => (b.h || "ct") === h)
          .sort((a, b) => DOM.findIndex((d) => d.id === a.d) - DOM.findIndex((d) => d.id === b.d)),
        [a, b] = ROUTE[h];
      return l.map((n, i) => {
        const t = l.length === 1 ? (h === "lt" ? 1 : 0.5) : i / (l.length - 1);
        return {
          n,
          x: a[0] + (b[0] - a[0]) * t,
          y: a[1] + (b[1] - a[1]) * t + (h === "lt" ? 0 : Math.sin(i * 2.4) * 2.4),
        };
      });
    });
    $("v-boss").innerHTML =
      `<div class="haut"><h2>Route des boss</h2><span class="mono">${vus}/${bs.length} vaincus</span></div><p class="bm-lu" id="bm-lu" aria-live="polite"></p><div class="mont"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="m3" d="M12 100 27 56H33L42 30H47L53 9H61L69 30H73L82 56H86L98 100Z"/><path class="tr" d="M31 60H35L44 34H49L54 17H60L67 34H71L79 60M37 60 46 38H50L55 25H59L65 38H69L75 60"/><path class="m2" d="M0 100V62H5L11 48H22L25 42H47L50 48H62L65 42H80L86 54H92L96 62H100V100Z"/><path class="tr" d="M0 67H7L13 53H24L27 47H45L48 53H64L67 47H78L84 59H90L94 67H100M0 72H9L15 58H26L29 52H43L46 58H66L69 52H76L82 64H88L92 72H100"/><path class="m1" d="M0 100V84H8L12 77H30L33 82H52L57 73H74L77 77H86L90 69H100V100Z"/><path class="tr" d="M0 89H10L14 82H28L31 87H54L59 78H72L75 82H88L92 74H100M0 94H12L16 87H26L29 92H56L61 83H70L73 87H90L94 79H100"/><path class="ch" d="M7 82 93 71 85 51 15 41 27 24 57 11" vector-effect="non-scaling-stroke"/></svg>${HOR.map(
        (h) => {
          const l = bs.filter((b) => (b.h || "ct") === h);
          return `<span class="mh ${h}">${HZ[h][0]}<small>${l.filter(fait).length}/${l.length}, ${HZ[h][1]}</small></span>`;
        },
      ).join("")}${pts
        .map(({ n, x: a, y: b }) => {
          const e = etat(n),
            ps = pres(n);
          return `<button class="bm ${e}${n.prop ? " prop" : ""}${n.id === pb?.b.id ? " vise" : ""}" type="button" data-q="${n.id}" data-bs="${n.d}|${n.h || "ct"}" data-aller="boss" style="left:${a.toFixed(1)}%;top:${b.toFixed(1)}%;--k:${pts.findIndex((q) => q.n === n)};--f:${ps.length ? ps.filter(fait).length / ps.length : 0}" aria-label="${esc(n.t)}, ${HZ[n.h || "ct"][0].toLowerCase()}"><i class="ti ti-${e === "fait" ? "trophy" : domOf(n.d)?.i || "swords"}" aria-hidden="true"></i></button>`;
        })
        .join(
          "",
        )}${((q) => (q ? `<span class="toi" style="left:${q.x.toFixed(1)}%;top:${q.y.toFixed(1)}%"><img src="/coulisses/boussole/images/core.webp" alt=""></span>` : ""))(pts.find((q) => q.n.id === pb?.b.id))}</div>`;
    lireBoss(pb?.b.id);
    const max = Math.max(RANGS[RANGS.length - 1][0], v.l + 1),
      part = (l) => ((l - 1) / (max - 1)) * 100;
    $("v-niv").innerHTML =
      `${bouclier(v.l, 50)}<div class="nv-t"><b>${rangDe(v.l)}</b><small>Niveau ${v.l}, encore ${fmt(v.b - x)} XP avant le ${v.l + 1}</small></div><div class="nv-p" role="img" aria-label="Niveau ${v.l} sur ${max}"><i class="nv-f" style="width:${part(v.l + v.p).toFixed(2)}%"></i>${RANGS.map(([l, t]) => `<span class="${v.l >= l ? "ok" : ""}" style="left:${part(l).toFixed(2)}%"><i></i>${t}<small>niv. ${l}</small></span>`).join("")}</div>`;
  }
  function lireBoss(id) {
    const e = $("bm-lu"),
      n = id && parId(id);
    if (!e) return;
    if (!n) {
      e.textContent = "Aucun boss défini.";
      return;
    }
    const ps = pres(n),
      r = ps.filter((p) => !fait(p)).length;
    e.innerHTML = `<b>${esc(n.t)}</b> ${esc(domOf(n.d)?.n || "")}, ${fait(n) ? "vaincu" : r ? `${r} bouclier${r > 1 ? "s" : ""} à briser` : "prêt à être vaincu"}`;
  }
  ["pointerover", "focusin"].forEach((t) =>
    $("v-boss").addEventListener(t, (e) => {
      const b = e.target.closest(".bm");
      if (b) lireBoss(b.dataset.q);
    }),
  );
  $("bs-g").addEventListener("scroll", () => fils(), { capture: true, passive: true });
  $("v-boss").addEventListener("pointerleave", () => lireBoss(prochainBoss()?.b.id));

  /* ---------- Habillage HUD : chaque repère lit une vraie donnée ---------- */
  const jours = (s) => {
    const [y, m, d] = s.split("-").map(Number),
      a = new Date();
    return Math.round(
      (new Date(y, m - 1, d) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5,
    );
  };
  const taux = (L) => (L.length ? Math.round((L.filter(fait).length / L.length) * 100) : 0);
  const regle = (cls, p, t) =>
    `<div class="regle ${cls}" style="--v:${p}"><i></i><span>${t} ${p} %</span></div>`;
  function habillage() {
    const ns = tous(),
      v = niv(xpTot(), 150),
      vie = ns.filter((n) => domOf(n.d)?.p === "vie"),
      bat = ns.filter((n) => domOf(n.d)?.p === "bat"),
      dates = ns.filter((n) => !fait(n) && n.quand).map((n) => jours(n.quand));
    const tard = dates.filter((j) => j < 0).length,
      sem = dates.filter((j) => j >= 0 && j < 7).length,
      elan = ns.filter(
        (n) => n.fait && typeof n.fait === "string" && Date.now() - Date.parse(n.fait) < 7 * 864e5,
      ).length;
    $("hudx").innerHTML =
      `<b class="hx a"></b><b class="hx b"></b><b class="hx c"></b><b class="hx d"></b>${regle("g", Math.round(v.p * 100), "Niveau")}${regle("d", taux(ns), "Sync")}`;
    $("alertes").innerHTML = S.ok
      ? `<span class="${tard ? "rouge" : ""}"><b>${tard}</b>en retard</span><span><b>${sem}</b>cette semaine</span><span><b>+${elan}</b>en 7 jours</span>`
      : "";
    const a = taux(vie),
      b = taux(bat);
    $("equil").innerHTML =
      `<span>Vie<b>${a} %</b></span><div><i class="g" style="width:${Math.max(2, a / 2)}%"></i><i class="d" style="width:${Math.max(2, b / 2)}%"></i></div><span><b>${b} %</b>Bâtir</span>`;
    radar();
    cibler(null);
    flancs();
  }
  /* Radar : un domaine par direction. Plus il avance, plus son écho approche du centre. */
  function radar() {
    const ns = tous();
    $("radar").innerHTML = `<i class="balai"></i>${DOM.map((d) => {
      const m = ns.filter((n) => dans(n, d.id)),
        r = 43 - taux(m) * 0.33,
        a = ((angleDom(d.id) - 90) * Math.PI) / 180,
        pret = m.some((n) => n.k === "b" && etat(n) === "dispo"),
        dd = m.some((n) => etat(n) === "dispo");
      return `<b class="${pret ? "pret" : dd ? "dispo" : ""}" data-r="${d.id}" style="left:${(50 + Math.cos(a) * r).toFixed(1)}%;top:${(50 + Math.sin(a) * r).toFixed(1)}%"></b>`;
    }).join("")}`;
  }
  /* ---------- La houle de circuits ----------
   Un câble par domaine, un tronçon par quête : or = acquise, crème = disponible, bleu = verrouillée. L'or part de la base de la vague et remonte.
   La mer du fond est commune à toutes les pages ; elle glisse quand la caméra change de volet ou de page. */
  const HOULE = { vif: null, plan: null, mer: "", cam: 0 },
    RE = { fait: 0, dispo: 1, verrou: 2 };
  const cables = () =>
    DOM.map((d) => ({
      id: d.id,
      q: tous()
        .filter((n) => n.d === d.id)
        .sort((a, b) => RE[etat(a)] - RE[etat(b)] || (a.k === "b") - (b.k === "b") || ordre(a, b))
        .map((n) => ({ id: n.id, e: etat(n), b: n.k === "b" })),
    }));
  function vague() {
    const cv = $("vague"),
      box = $("v-racines"),
      w = box.clientWidth,
      h = box.clientHeight,
      m = orr?.mesure?.();
    if (!w || !h) return;
    const mob = MOB(),
      sc = $("scene"),
      M = m || {
        w: sc.clientWidth,
        h: sc.clientHeight,
        cx: sc.clientWidth / 2,
        cy: sc.clientHeight / 2,
        sc: Math.min(sc.clientWidth, sc.clientHeight) * 0.49,
        st: 100,
        rx: 200,
        ry: 180,
      };
    const u = mob ? 1 : Math.max(0.8, Math.min(1.5, h / 706)),
      cx = sc.offsetLeft + M.cx,
      cy = sc.offsetTop + M.cy,
      a = M.sc * 0.46 + (mob ? 10 : 46 * u);
    HOULE.plan = ONDE.deferlante(cv, w, h, {
      cx,
      cy,
      a,
      b: mob ? Math.max(a, M.ry * 0.86) : a,
      h,
      x0: sc.offsetLeft,
      cables: cables(),
      gap: mob ? 4.6 : 7.6 * u,
      par: mob ? 4 : 3,
      mob,
      vif: HOULE.vif,
      u,
    });
  }
  function mer() {
    const box = $("mer"),
      W = box.clientWidth,
      H = innerHeight,
      k = W + "x" + H;
    if (HOULE.mer === k || !W) return;
    HOULE.mer = k;
    const mob = MOB(),
      w = W + 480,
      u = mob ? 0.7 : Math.max(0.85, H / 860);
    ONDE.lame($("mer1"), w, Math.round(330 * u), {
      g: 7,
      y: 96 * u,
      amp: 82 * u,
      pas: 270 * u,
      n: 4,
      gap: 12,
      fond: "#182f4d",
      trait: "#34557a",
      noeud: "#182f4d",
      puce: ["#34557a", "#4a6f93"],
      pil: "#26496a",
    });
    ONDE.lame($("mer2"), w, Math.round(210 * u), {
      g: 23,
      y: 74 * u,
      amp: 58 * u,
      pas: 330 * u,
      n: 5,
      gap: 11,
      fond: "#16405a",
      trait: "#5d8fa3",
      noeud: "#16405a",
      puce: ["#5d8fa3", "#7fa9b4", "#e08a2c"],
      pil: "#2c6d80",
    });
  }
  function camera() {
    const i = S.vue === "carte" ? VL.p : 2 + PAGES.indexOf(S.vue);
    $("mer").style.setProperty("--cam", i.toFixed(3));
    $("mer").dataset.vue = S.vue === "carte" ? VOLETS[VL.i] : S.vue;
  }
  /* Des impulsions remontent les câbles disponibles : la vague attend que tu la nourrisses */
  let fluxR = 0,
    fluxT = 0,
    billes = [];
  function flux(t) {
    fluxR = 0;
    const cv = $("flux");
    if (
      S.vue !== "carte" ||
      VL.p > 0.98 ||
      !$("arbre").hidden ||
      document.hidden ||
      RM() ||
      !HOULE.plan
    ) {
      billes = [];
      return;
    }
    const w = cv.parentElement.clientWidth,
      h = cv.parentElement.clientHeight,
      O = ONDE,
      c = O.toile(cv, w, h),
      dt = Math.min(0.05, (t - fluxT) / 1000 || 0.016);
    fluxT = t;
    const max = MOB() ? 3 : 7;
    while (billes.length < max) {
      const L = HOULE.plan.plan.filter(
          (x) => (x.e === "dispo" || x.e === "fait") && x.p.length > 1,
        ),
        x = L[Math.floor(Math.random() * L.length)];
      if (!x) break;
      billes.push({
        p: x.p,
        l: O.longueur(x.p),
        s: -Math.random() * 500,
        v: 190 + Math.random() * 120,
        or: x.e === "fait",
      });
    }
    billes.forEach((b) => {
      b.s += b.v * dt;
      if (b.s <= 0) return;
      const q = O.coupe(b.p, Math.max(0, b.s - (b.long || 34)), Math.min(b.l, b.s));
      O.trait(c, q, b.gros ? "#ffdf9a" : C_BILLE, b.gros ? 5 : 3.6);
    });
    billes = billes.filter((b) => b.s < b.l + 40);
    fluxR = requestAnimationFrame(flux);
  }
  const C_BILLE = "#ffd27a";
  function fluxGo() {
    if (!fluxR && !RM()) fluxR = requestAnimationFrame(flux);
  }
  /* Quête acquise sur la carte : son câble s'allume de la base jusqu'au tronçon gagné */
  function charge(id) {
    const x = HOULE.plan?.plan.find((t) => t.q?.id === id);
    if (!x || RM() || S.vue !== "carte" || VL.i) return;
    const p = HOULE.plan.plan.filter((t) => t.v === x.v && t.s <= x.s).flatMap((t) => t.p);
    billes.push({ p, l: ONDE.longueur(p), s: 1, v: ONDE.longueur(p) / 0.8, long: 130, gros: true });
    fluxGo();
  }

  /* Fiche de cible : le domaine survolé, sinon celui de la quête suivie */
  let cibleD = "";
  function cibler(id) {
    const n0 = suiviQ(),
      d = domOf(id === "__coeur" ? "" : id || "") || (id === "__coeur" ? null : domOf(n0?.d));
    if (id !== null || !cibleD) cibleD = id || "";
    document
      .querySelectorAll("#radar b")
      .forEach((e) => e.classList.toggle("vu", e.dataset.r === d?.id));
    const vf = domOf(id || "")?.id || null;
    if (vf !== HOULE.vif) {
      HOULE.vif = vf;
      vague();
    }
    if (!id) {
      $("fcible").innerHTML = "";
      return;
    }
    if (!d) {
      const x = xpTot(),
        v = niv(x, 150);
      $("fcible").innerHTML =
        id === "__coeur"
          ? `<span>Héros</span><b>Cheikh Core</b><small>${rangDe(v.l)}, niveau ${v.l}</small>${segs(v.p * 12, 12)}`
          : "";
      return;
    }
    const m = tous().filter((n) => dans(n, d.id)),
      v = niv(xpDom(d.id), 60),
      dd = m.filter((n) => etat(n) === "dispo").sort(ordre),
      s = m.length ? dd[0] : null;
    $("fcible").innerHTML =
      `<span>${id ? "Cible" : "Quête suivie"}</span><b>${esc(d.n)}</b><small>${m.length ? `Niveau ${v.l}, ${m.filter(fait).length} sur ${m.length}` : "Zone à explorer"}</small>${m.length ? segs(m.filter(fait).length, m.length) : ""}${s ? `<em>${esc(s.t)}</em>` : ""}`;
  }
  /* Équerres sur la planète survolée à la souris (au clavier, le viseur s'en charge) */
  let verR = 0;
  function verrouiller(id) {
    capVers(id === "__coeur" ? null : id);
    cibler(id);
    const v = $("verrou");
    cancelAnimationFrame(verR);
    if (!id || CL.on) {
      v.classList.remove("on");
      return;
    }
    const f = () => {
      const r = orr?.ou?.(id),
        b = $("scene").getBoundingClientRect();
      if (!r || CL.on || VL.i) {
        v.classList.remove("on");
        return;
      }
      v.style.cssText = `left:${r.left - b.left - 8}px;top:${r.top - b.top - 8}px;width:${r.width + 16}px;height:${r.height + 16}px`;
      v.classList.add("on");
      verR = requestAnimationFrame(f);
    };
    f();
  }
  /* Panneaux de part et d'autre de la carte jouable */
  function flancs() {
    const d = DOM[PAQ.i],
      m = tous().filter((n) => dans(n, d.id)),
      dd = m
        .filter((n) => n.k !== "b" && etat(n) === "dispo")
        .sort((a, b) => (a.quand || "9999").localeCompare(b.quand || "9999")),
      n = dd[0],
      e = n && echeance(n.quand),
      bp = m.find((x) => x.k === "b" && etat(x) === "dispo");
    $("fl-g").innerHTML =
      `<h4>${bp ? "Boss prêt à être vaincu" : "Prochaine quête"}</h4>${bp ? `<b>${esc(bp.t)}</b><small>+${fmt(xpDe(bp))} XP, tous ses boucliers sont brisés</small>` : n ? `<b>${esc(n.t)}</b><small>+${fmt(xpDe(n))} XP${e ? `, ${e.t}` : ""}</small>${dd.length > 1 ? `<small>${dd.length - 1} autre${dd.length > 2 ? "s" : ""} disponible${dd.length > 2 ? "s" : ""}</small>` : ""}` : `<b>${m.length ? "Tout est verrouillé ou acquis" : "Rien de tracé ici"}</b><small>Touche N pour en écrire une</small>`}`;
    $("fl-d").innerHTML = `<h4>Boss du domaine</h4><ul>${HOR.map((h) => {
      const b = m.filter((x) => x.k === "b" && (x.h || "ct") === h)[0],
        ps = b ? pres(b) : [],
        f = ps.filter(fait).length;
      return `<li class="${b ? etat(b) : "vide"}"><i class="ti ti-${b ? HZ[h][3] : "plus"}"></i><div><small>${HZ[h][0]}</small><b>${b ? esc(b.t) : "À définir"}</b>${b && ps.length ? segs(f, ps.length) : ""}</div></li>`;
    }).join("")}</ul>`;
  }

  /* Molette : un cran, un volet. L'élan d'un pavé tactile ne compte qu'une fois. */
  let mol = { t: 0, pris: false };
  $("vue-carte").addEventListener(
    "wheel",
    (e) => {
      if (MOB() || e.ctrlKey) return;
      const t = performance.now(),
        neuf = t - mol.t > 160;
      mol.t = t;
      if (neuf) mol.pris = false;
      if (mol.pris) return;
      const zone = e.target.closest(".volet"),
        hz = Math.abs(e.deltaX) > Math.abs(e.deltaY),
        d = hz ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 8) return;
      if (!hz) {
        const s = e.target.closest(".def") || zone;
        if (
          s &&
          s.scrollHeight > s.clientHeight + 4 &&
          (d > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : s.scrollTop > 2)
        )
          return;
      }
      mol.pris = true;
      if (hz && VL.i === 1) tourner(PAQ.i + Math.sign(d));
      else volet(VL.i + Math.sign(d));
    },
    { passive: true },
  );
  addEventListener("resize", () => {
    mer();
    if (S.vue === "carte") {
      paquetPeindre();
      requestAnimationFrame(vague);
    }
  });
  /* Le boss le plus entamé, puis celui qui a le moins de boucliers */
  function prochainBoss() {
    return (
      tous()
        .filter((n) => n.k === "b" && !fait(n))
        .map((b) => {
          const ps = pres(b);
          return { b, f: ps.filter(fait).length, t: ps.length };
        })
        .sort(
          (a, b) =>
            (b.t ? b.f / b.t : 1) - (a.t ? a.f / a.t : 1) ||
            ZI[a.b.h || "ct"] - ZI[b.b.h || "ct"] ||
            a.t - b.t,
        )[0] || null
    );
  }
  const aFaire = () =>
    tous()
      .filter((n) => n.k !== "b" && etat(n) === "dispo")
      .sort((a, b) => (a.quand || "9999").localeCompare(b.quand || "9999") || xpDe(a) - xpDe(b));
  /* Compteurs : une seule animation, brève (1,2 s), lancée quand ils deviennent visibles (Glide p10) */
  let compteFait = false;
  function compteurs() {
    if (compteFait || !S.ok || !G || RM()) return;
    const bs = [...document.querySelectorAll("#hudc .st dd")];
    if (!bs.length || !VL.i) return;
    compteFait = true;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        bs.forEach((b) => {
          const fin = +b.textContent.replace(/\D/g, "") || 0,
            o = { v: 0 };
          G.to(o, {
            v: fin,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: () => {
              b.textContent = fmt(o.v);
            },
          });
        });
      },
      { threshold: 0.4 },
    );
    bs.forEach((b) => io.observe(b));
  }
  /* Quête suivie : celle que tu choisis (Journal ou arbre), sinon la plus proche échéance */
  const suiviQ = () => {
    const n = S.suivi && parId(S.suivi);
    return n && !fait(n) ? n : aFaire()[0] || null;
  };
  async function suivre(id) {
    const avant = S.suivi,
      v = S.suivi === id ? "" : id;
    S.suivi = v;
    tout();
    toast(
      v
        ? "Quête suivie : elle s’affiche sur la carte."
        : "Suivi automatique : la plus proche échéance.",
    );
    ecritures++;
    sauve();
    try {
      await store.doc("profil/suivi").set({ id: v });
    } catch {
      S.suivi = avant;
      tout();
      toast(
        "Le suivi n’a pas pu être enregistré.",
        { label: "Réessayer", fn: () => suivre(id) },
        10000,
      );
    } finally {
      ecritures--;
      sauve();
    }
  }
  function suivie() {
    const el = $("suivie"),
      n = S.ok ? suiviQ() : null;
    const ns = tous(),
      f = ns.filter(fait).length;
    $("sync").textContent = ns.length
      ? `${f} quête${f > 1 ? "s" : ""} allumée${f > 1 ? "s" : ""} sur ${ns.length}`
      : "";
    if (!n) {
      el.innerHTML =
        S.ok && !ns.length
          ? '<span class="hl"><i></i>Partie vide</span><b>Restaure ta sauvegarde, ou écris ta première quête.</b><div class="act"><button class="acq" type="button" data-carnets>Restaurer</button><button class="vers" type="button" data-nouveau="">Nouvelle quête</button></div>'
          : "";
      return;
    }
    const d = domOf(n.d),
      xp = fmt(xpDe(n)),
      e = echeance(n.quand),
      libre = etat(n) === "dispo";
    el.innerHTML = `<span class="hl"><i></i>Quête suivie</span><b>${esc(n.t)}</b><small>${esc(d?.n || "")}, +${xp} XP${e ? `, ${e.t}` : ""}</small><div class="act">${libre ? `<button class="acq" type="button" data-coche="${n.id}">Acquérir</button>` : ""}<button class="vers" type="button" data-ouvre="${n.id}" data-dom="${n.d}">Voir l’arbre</button></div>`;
  }
  /* Boussole HUD : cap qui pivote vers le domaine survolé */
  const PX = 3.4,
    CARD = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    CAP = { h: 0 };
  const angleDom = (id) => (DOM.findIndex((d) => d.id === id) * 360) / DOM.length;
  function boussole() {
    const p = $("cap-piste");
    if (!p || p.childElementCount) return;
    let h = "";
    for (let deg = -360; deg <= 720; deg += 5) {
      const n = ((deg % 360) + 360) % 360;
      h += `<i class="t${deg % 15 ? "" : " m"}" style="left:${deg * PX}px"></i>`;
      if (n % 45 === 0)
        h += `<span class="c${n ? "" : " n"}" style="left:${deg * PX}px">${CARD[n / 45]}</span>`;
    }
    DOM.forEach((d) =>
      [-360, 0, 360].forEach((o) => {
        h += `<span class="d" data-cap="${d.id}" style="left:${(angleDom(d.id) + o) * PX}px"><i class="ti ti-${d.i}"></i></span>`;
      }),
    );
    p.innerHTML = h;
    capPeindre();
  }
  function capPeindre() {
    const p = $("cap-piste");
    if (!p) return;
    p.style.transform = `translateX(${(-CAP.h * PX).toFixed(1)}px)`;
    const n = Math.round(((CAP.h % 360) + 360) % 360),
      proche = DOM.find((d) => Math.abs(((angleDom(d.id) - n + 540) % 360) - 180) < 6);
    $("cap-lu").textContent = proche
      ? `${proche.n.toUpperCase()} · ${n}°`
      : `${CARD[Math.round(n / 45) % 8]} · ${n}°`;
  }
  function capVers(id) {
    document
      .querySelectorAll("#cap-piste .d")
      .forEach((e) => e.classList.toggle("on", e.dataset.cap === id));
    if (!id) return;
    let cible = angleDom(id);
    while (cible - CAP.h > 180) cible -= 360;
    while (CAP.h - cible > 180) cible += 360;
    if (G && !RM())
      G.to(CAP, {
        h: cible,
        duration: 0.6,
        ease: "power3.out",
        overwrite: true,
        onUpdate: capPeindre,
      });
    else {
      CAP.h = cible;
      capPeindre();
    }
  }
  function capDispo() {
    DOM.forEach((d) => {
      const dd = tous().some((n) => dans(n, d.id) && etat(n) === "dispo");
      document
        .querySelectorAll(`#cap-piste .d[data-cap="${d.id}"]`)
        .forEach((e) => e.classList.toggle("dispo", dd));
    });
  }

  /* ---------- Boss : écran de sélection ---------- */
  let gar = null;
  const bossDe = (d, h) =>
    tous()
      .filter((n) => n.k === "b" && dans(n, d) && (n.h || "ct") === h)
      .sort(ordre);
  function bossSel() {
    if (!S.bs) {
      const p = prochainBoss();
      if (!S.ok) return { d: DOM[0].id, h: "ct", i: 0, l: [], b: null };
      S.bs = p ? { d: p.b.d, h: p.b.h || "ct", i: 0 } : { d: DOM[0].id, h: "ct", i: 0 };
    }
    const l = bossDe(S.bs.d, S.bs.h),
      i = Math.min(S.bs.i || 0, Math.max(0, l.length - 1));
    return { ...S.bs, i, l, b: l[i] || null };
  }
  const QUESTION = {
    ct: "Dans trois mois, quel résultat prouvera que ce domaine a bougé ?",
    mt: "Dans un an, qu’est-ce qui sera impossible à nier ?",
    lt: "Dans trois ans et plus, qu’auras-tu bâti ici ?",
  };
  function boss() {
    const c = bossSel(),
      { b, d, h } = c,
      dm = domOf(d),
      ps = b ? pres(b) : [],
      reste = ps.filter((p) => !fait(p)),
      ok = ps.filter(fait),
      e = b ? etat(b) : "vide",
      foc = document.activeElement?.dataset?.bs;
    /* barre de vie : un segment par bouclier, plus le coup final */
    $("bs-vie").innerHTML =
      `<span class="mono">${esc(dm.n)}, ${HZ[h][0].toLowerCase()}${c.l.length > 1 ? `, boss ${c.i + 1} sur ${c.l.length}` : ""}</span><h2 id="t-boss">${b ? esc(b.t) : "Boss à définir"}</h2>${b ? `<div class="vie" role="img" aria-label="${e === "fait" ? "Boss vaincu" : `${reste.length} boucliers restants sur ${ps.length}`}"><i class="fin${e === "fait" ? " ko" : ""}"></i>${reste.map(() => "<i></i>").join("")}${ok.map(() => '<i class="ko"></i>').join("")}</div><small>${e === "fait" ? `Vaincu le ${new Date(b.fait).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : reste.length ? `${reste.length} bouclier${reste.length > 1 ? "s" : ""} à briser sur ${ps.length}` : ps.length ? "Tous les boucliers sont brisés : il est à ta portée" : "Aucun bouclier : affronte-le directement"}</small>` : `<small>${HZ[h][1]}</small>`}`;
    $("bs-img").className = "bs-img " + e;
    $("bs-img").dataset.h = h;
    $("bs-img").innerHTML =
      `<img src="/coulisses/boussole/images/hd/${b?.d || d}.webp" alt=""><img class="bs-cr" src="/coulisses/boussole/images/jeu/${b?.d || d}.webp" alt="">`;
    $("bs-hz").innerHTML = HOR.map(
      (k) => `<button type="button" data-hz="${k}" aria-pressed="${k === h}">${HZ[k][0]}</button>`,
    ).join("");
    $("bs-g").innerHTML = b
      ? `<div class="tete-pan">Boucliers<b>${ok.length}/${ps.length}</b></div>${
          ps.length
            ? `<ul>${[...reste]
                .sort((x, y) => (etat(x) === "verrou") - (etat(y) === "verrou"))
                .concat(ok)
                .map(
                  (p) =>
                    `<li class="ph${fait(p) ? " ok" : ""}">${marque(p)}<button class="t" type="button" data-ouvre="${p.id}" data-dom="${dans(p, d) ? d : p.d}">${esc(p.t)}</button>${etat(p) === "dispo" ? `<button class="prend" type="button" data-coche="${p.id}" aria-label="Acquérir ${esc(p.t)}, ${fmt(xpDe(p))} XP" title="Acquérir"><i class="ti ti-sword" aria-hidden="true"></i>+${fmt(xpDe(p))}</button>` : "<span></span>"}</li>`,
                )
                .join("")}</ul>`
            : '<p style="font-size:15px;color:var(--beton)">Ce boss n’a pas de prérequis. Ajoutes-en pour le découper en étapes : chacun devient un bouclier.</p>'
        }`
      : `<div class="tete-pan">Un bon boss</div><ul>${[
          ["target-arrow", "Un résultat, pas une activité"],
          ["eye", "Vérifiable en une phrase, par oui ou par non"],
          ["clock", `Tenable dans l’horizon : ${HZ[h][1]}`],
        ]
          .map(
            ([i, t]) =>
              `<li class="ph"><span class="mq" aria-hidden="true"><i class="ti ti-${i}"></i></span><span class="t" style="grid-column:span 2">${t}</span></li>`,
          )
          .join("")}</ul>`;
    const su = b ? succ(b.id) : [];
    $("bs-d").innerHTML =
      `<div class="tete-pan">Récompense</div><div class="prix"><b>+${fmt(b ? xpDe(b) : HZ[h][2])}</b><span>XP pour<br>Cheikh Core</span></div>${
        b
          ? `<div class="bs-etats"><span class="puce ${e}">${libEtat(b)}</span>${b.prop && e !== "fait" ? '<span class="puce prop">Proposition</span>' : ""}</div>${b.note ? `<p>${esc(b.note)}</p>` : ""}${su.length ? `<div class="bs-suite"><span class="mono">Ouvre la voie à</span>${su.map((x) => `<span>${esc(x.t)}</span>`).join("")}</div>` : ""}
    <div class="bs-act">${e !== "fait" ? `<button class="acq btn" type="button" data-affronte="${b.id}"><kbd>A</kbd>Affronter</button>${JEU.CB[b.id] ? `<small class="rec">${JEU.CB[b.id].n} tentative${JEU.CB[b.id].n > 1 ? "s" : ""}, record ${JEU.CB[b.id].max} %</small>` : ""}` : ""}${b.prop && e !== "fait" ? `<button class="btn" type="button" data-valide="${b.id}">Valider ce boss</button>` : ""}<div class="duo-b"><button class="btn" type="button" data-ouvre="${b.id}" data-dom="${d}">Voir l’arbre</button><button class="btn" type="button" data-edite="${b.id}">Modifier</button></div>${e === "fait" ? `<button class="btn" type="button" data-coche="${b.id}">Rouvrir le combat</button>` : ""}</div>`
          : `<p>${QUESTION[h]}</p><div class="bs-act"><button class="btn or" type="button" data-nouveau="${d}" data-h="${h}">Définir ce boss</button></div>`
      }`;
    /* tableau de sélection : onze domaines, trois horizons */
    const cs = (n, dd, hh, i) => {
      const st = n ? etat(n) : "vide",
        cur = dd === d && hh === h && i === c.i;
      return `<button class="cs ${st}${n?.prop && st !== "fait" ? " prop" : ""}" type="button" data-bs="${dd}|${hh}|${i}"${cur ? ' aria-current="true"' : ""} style="--im:url(/coulisses/boussole/images/${dd}.webp)" aria-label="${esc(domOf(dd).n)}, ${HZ[hh][0].toLowerCase()} : ${n ? `${esc(n.t)}, ${libEtat(n)}` : "à définir"}"><span class="im"></span><i class="ti ti-${st === "fait" ? "trophy" : st === "dispo" ? "swords" : n ? icone(n) : "plus"}" aria-hidden="true"></i></button>`;
    };
    $("rost").innerHTML =
      `<span></span>${DOM.map((x) => `<span class="rd${x.id === d ? " on" : ""}">${esc(x.n)}</span>`).join("")}${HOR.map(
        (hh) =>
          `<span class="rh">${HZ[hh][0]}<small>${HZ[hh][1]}</small></span>${DOM.map((x) => {
            const l = bossDe(x.id, hh);
            return `<div class="case${hh === h ? "" : " hors"}">${l.length ? l.map((n, i) => cs(n, x.id, hh, i)).join("") : cs(null, x.id, hh, 0)}</div>`;
          }).join("")}`,
      ).join("")}<i class="viseur" id="viseur" aria-hidden="true"></i>`;
    if (foc) document.querySelector(`#rost [data-bs="${foc}"]`)?.focus({ preventScroll: true });
    viser(false);
    fondBoss(b?.d || d);
    fils();
    $("vue-boss").classList.toggle("sans-3d", !FX.gl);
    if (!MOB() && FX.gl) {
      if (!gar) gar = FX.gardien($("bs-3d"));
      gar?.montrer({
        cle: b ? b.id : `vide-${d}-${h}`,
        dom: b?.d || d,
        h,
        etat: e,
        phases: ps.map(fait),
      });
      gar?.marche(S.vue === "boss" && $("arbre").hidden);
    }
  }
  /* Chaque bouclier est un fil qui alimente le gardien. Bouclier brisé : le fil est coupé, l'énergie s'arrête à la pastille d'or. */
  function fils() {
    const svg = $("bs-fils"),
      box = $("vue-boss"),
      c = bossSel(),
      b = c.b;
    if (MOB() || box.hidden) {
      svg.innerHTML = "";
      return;
    }
    const B = box.getBoundingClientRect(),
      P = $("bs-g").getBoundingClientRect(),
      D = $("bs-d").getBoundingClientRect(),
      T = $("bs-3d").getBoundingClientRect(),
      cx = (P.right + D.left) / 2 - B.left,
      cy = T.top + T.height * 0.455 - B.top,
      R = Math.min(T.height * 0.36, (D.left - P.right) * 0.33),
      x0 = P.right - B.left + 9;
    svg.setAttribute("viewBox", `0 0 ${Math.round(B.width)} ${Math.round(B.height)}`);
    const rang = [...$("bs-g").querySelectorAll("li.ph")]
      .map((l) => {
        const r = l.getBoundingClientRect();
        return {
          y: r.top + r.height / 2 - B.top,
          ok: l.classList.contains("ok"),
          lib: !!l.querySelector(".prend"),
        };
      })
      .filter((r) => r.y > P.top - B.top + 30 && r.y < P.bottom - B.top - 8);
    let h = "";
    const n = rang.length,
      but = (i) => cy + (i - (n - 1) / 2) * 13,
      bord = (y) => cx - Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)) - 7;
    if (b)
      rang.forEach((r, i) => {
        const Y = but(i),
          dy = Math.abs(r.y - Y),
          fin = bord(Y),
          dep = Math.max(
            x0 + 14,
            Math.min(fin - dy - 16, x0 + 26 + (r.y < Y ? i : n - 1 - i) * 13),
          ),
          k = Math.max(0, Math.min(dy, fin - 12 - dep)),
          d = `M${x0} ${r.y}H${dep}V${r.y < Y ? Y - k : Y + k}L${dep + k} ${Y}H${fin}`,
          col = r.ok ? "#eab04c" : "#d4552f";
        if (r.ok)
          h += `<path d="M${x0} ${r.y}H${x0 + 16}" stroke="${col}"/><circle cx="${x0 + 20}" cy="${r.y}" r="4" fill="${col}"/><path d="${d}" stroke="#93a1b8" stroke-opacity=".34" stroke-dasharray=".1 9"/>`;
        else
          h += `<path class="fil" d="${d}" stroke="${col}" stroke-opacity="${r.lib ? 1 : 0.55}"/><circle cx="${x0}" cy="${r.y}" r="3.6" fill="#0c1628" stroke="${col}" stroke-width="2"/><circle cx="${fin}" cy="${Y}" r="4" fill="${col}"/>`;
      });
    const f = b && fait(b),
      xd = D.left - B.left - 9;
    if (b)
      [-13, 0, 13].forEach((o, i) => {
        const Y = cy + o,
          y1 = D.top - B.top + D.height / 2 + o,
          dy = y1 - Y,
          deb = 2 * cx - bord(Y),
          m = Math.max(deb + 10, xd - Math.abs(dy) - 22 - i * 9),
          k = Math.min(Math.abs(dy), xd - 10 - m);
        h += `<path d="M${deb} ${Y}H${m}L${m + k} ${Y + Math.sign(dy) * k}H${xd}" stroke="${f ? "#eab04c" : "#93a1b8"}" stroke-opacity="${f ? 1 : 0.5}"${f ? "" : ' stroke-dasharray=".1 9"'}/><circle cx="${xd}" cy="${Y + Math.sign(dy) * k}" r="3.6" fill="${f ? "#eab04c" : "#0c1628"}" stroke="#eab04c" stroke-width="2"/>`;
      });
    svg.innerHTML = h;
    const cv = $("bs-mer"),
      k = B.width + "x" + B.height;
    if (cv.dataset.k !== k) {
      cv.dataset.k = k;
      const H = Math.round($("rost").getBoundingClientRect().height + 96);
      ONDE.lame(cv, Math.round(B.width), H, {
        g: 61,
        y: 62,
        amp: 42,
        pas: 210,
        n: 5,
        gap: 10,
        fond: "#16405a",
        bord: "#5d8fa3",
        trait: "#7fa9b4",
        noeud: "#16405a",
        puce: ["#7fa9b4", "#e08a2c"],
        pil: "#2c6d80",
      });
    }
  }
  let viseurPos = null;
  function viser(anime) {
    const v = $("viseur"),
      a = document.querySelector("#rost [aria-current]"),
      r = $("rost");
    if (!v || !a || MOB()) return;
    const A = a.getBoundingClientRect(),
      R = r.getBoundingClientRect(),
      p = { x: A.left - R.left, y: A.top - R.top, width: A.width, height: A.height },
      de = viseurPos;
    viseurPos = p;
    if (anime && de && G && !RM()) G.fromTo(v, de, { ...p, duration: 0.25, ease: "power3.out" });
    else {
      v.style.transform = `translate(${p.x}px,${p.y}px)`;
      v.style.width = p.width + "px";
      v.style.height = p.height + "px";
    }
  }
  let fondB = null;
  function fondBoss(d) {
    if (fondB === d) return;
    fondB = d;
    const box = $("bs-fond"),
      im = new Image(),
      v = [...box.children];
    im.src = `/coulisses/boussole/images/hd/${d}.webp`;
    im.alt = "";
    box.appendChild(im);
    if (G && !RM()) {
      G.fromTo(
        im,
        { opacity: 0, scale: 1.08 },
        { opacity: 1, scale: 1, duration: 0.9, ease: "power2.out" },
      );
      v.forEach((x) => G.to(x, { opacity: 0, duration: 0.6, onComplete: () => x.remove() }));
    } else v.forEach((x) => x.remove());
  }
  function choisirBoss(d, h, i = 0) {
    const de = viseurPos;
    S.bs = { d, h, i };
    son("choix");
    boss();
    viseurPos = de;
    viser(true);
    document
      .querySelector("#rost [aria-current]")
      ?.scrollIntoView({ block: "nearest", inline: "center", behavior: RM() ? "auto" : "smooth" });
    if (!G || RM()) return;
    apparait("#bs-vie > *", { y: 12 }, 0.04);
    apparait("#bs-g > *", { x: -14 }, 0.04);
    apparait("#bs-d > *", { x: 14 }, 0.04);
  }
  /* Entrée courte : la valeur d'arrivée est toujours écrite, jamais relue en route */
  const apparait = (cible, de, pas = 0.03, delai = 0, duree = 0.3) => {
    if (!G || RM()) return;
    const els = [...document.querySelectorAll(cible)].slice(0, 48);
    if (els.length)
      G.fromTo(
        els,
        { ...de, opacity: 0 },
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: duree,
          ease: "power3.out",
          stagger: pas,
          delay: delai,
          overwrite: true,
          clearProps: "transform,translate,rotate,scale,opacity",
        },
      );
  };

  /* ---------- Cheikh Core : fiche de personnage ---------- */
  function exploits() {
    const ns = tous(),
      q = ns.filter((n) => n.k !== "b" && fait(n)),
      b = ns.filter((n) => n.k === "b" && fait(n)),
      touches = DOM.filter((d) => ns.some((n) => dans(n, d.id) && fait(n))).length,
      bosses = ns.filter((n) => n.k === "b");
    const cases = DOM.reduce((t, d) => t + HOR.filter((h) => bossDe(d.id, h).length).length, 0),
      aLheure = q.filter((n) => n.quand && n.fait.slice(0, 10) <= n.quand).length,
      L = [
        ["shoe", "Premier pas", "Acquérir une quête", q.length, 1],
        ["flame", "Sur la lancée", "Acquérir 10 quêtes", q.length, 10],
        ["mountain", "Endurance", "Acquérir 25 quêtes", q.length, 25],
        ["sword", "Premier combat", "Vaincre un boss", b.length, 1],
        ["swords", "Chasseur", "Vaincre 5 boss", b.length, 5],
        [
          "crown",
          "Vision longue",
          "Vaincre un boss long terme",
          b.filter((n) => n.h === "lt").length,
          1,
        ],
        ["compass", "Équilibre", "Avancer dans 5 domaines", touches, 5],
        ["calendar-check", "À l’heure", "5 quêtes acquises avant l’échéance", aLheure, 5],
        [
          "stack-2",
          "Bâtisseur",
          "Terminer un grand projet",
          q.filter((n) => n.s === "p").length,
          1,
        ],
        [
          "signature",
          "Parole donnée",
          "Valider tous les boss proposés",
          bosses.filter((n) => !n.prop).length,
          Math.max(1, bosses.length),
        ],
        ["map-search", "Cartographe", "Définir les 33 boss", cases, 33],
      ];
    const GO = [
      "journal",
      "journal",
      "journal",
      "boss",
      "boss",
      "boss lt",
      "identite",
      "journal",
      "journal",
      "boss prop",
      "boss vide",
    ];
    return L.map(([i, t, s2, v, m], x) => ({
      i,
      t,
      s: s2,
      v: Math.min(v, m),
      m,
      ok: v >= m,
      x,
      go: GO[x].split(" ")[0],
      quoi: GO[x].split(" ")[1],
    }));
  }
  function core() {
    const c = S.core || {},
      x = xpTot(),
      v = niv(x, 150),
      ns = tous(),
      suite = RANGS.find((r) => r[0] > v.l),
      eveil = DOM.filter((d) => xpDom(d.id) > 0).length;
    /* Colonne de gauche : qui tu es. Colonne de droite : tes planètes, « signe, maison ». */
    const R = [
      ["sun", "Soleil", c.soleil, "p-soleil"],
      ["sunrise", "Ascendant", c.ascendant, "p-asc"],
      [
        "star",
        "Naissance",
        c.naissance ? `${dateFr(c.naissance)} ${c.naissance.slice(0, 4)}` : "",
        "p-naissance",
      ],
      ["clock", "Heure", c.heure, "p-heure"],
      ["map-pin", "Lieu", c.lieu, "p-lieu"],
      ["route", "Chemin de vie", c.chemin, "p-chemin"],
      ...[
        ["moon", "Lune", c.lune, "p-lune"],
        ["", "Mercure", c.mercure, "p-mercure"],
        ["venus", "Vénus", c.venus, "p-venus"],
        ["mars", "Mars", c.mars, "p-mars"],
      ].map(([i, k, v, ch]) => {
        const [sg, ...m] = (v || "").split(",");
        return [i, m.length ? `${k}, ${m.join(",").trim()}` : k, sg.trim(), ch];
      }),
    ];
    const MERCURE =
      '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7.5 3a4.5 4.5 0 0 0 9 0M12 16v6M9 19h6"/><circle cx="12" cy="12" r="4.2"/></svg>';
    $("pc-g").innerHTML =
      `<h2 id="t-core">Cheikh Core</h2><button class="vitrine carnets-m" type="button" data-carnets><i class="ti ti-notebook" aria-hidden="true"></i>Carnets</button><div class="pc-rang">${bouclier(v.l, 54)}<div><b>${rangDe(v.l)}</b><small>${suite ? `${suite[1]} au niveau ${suite[0]}` : "Rang le plus haut"}</small></div><a class="vitrine" href="/"><i class="ti ti-building-store" aria-hidden="true"></i>CEEXFolio</a></div>
    <div class="pc-xp">${segs(v.p * 14, 14)}<small><em>${fmt(x)}</em> / ${fmt(v.b)} XP avant le niveau ${v.l + 1}</small></div><button class="g-ouvre" type="button" data-gestes><i class="ti ti-hand-move" aria-hidden="true"></i>Régler les gestes</button>
    <div class="pc-st pan">${[
      [ns.filter((n) => n.k !== "b" && fait(n)).length, "quêtes acquises"],
      [ns.filter((n) => n.k === "b" && fait(n)).length, "boss vaincus"],
      [`${eveil}/11`, "domaines éveillés"],
    ]
      .map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`)
      .join("")}</div>
    <section class="pc-rel pan" aria-label="Reliques"><div class="tete-pan">Reliques<b>${R.filter((r) => r[2]).length}/${R.length}</b><button class="modif" type="button" id="edit-profil"><i class="ti ti-pencil" aria-hidden="true"></i>Modifier</button></div><ul>${R.map(([i, k, val, ch]) => `<li><button class="rl${val ? "" : " non"}" type="button" data-champ="${ch}" data-nom="${esc(k)}"><i class="ti${i ? " ti-" + i : ""}" aria-hidden="true">${i ? "" : MERCURE}</i><span class="rx"><span>${esc(k)}</span> <b>${val ? esc(val) : "À trouver"}</b></span></button></li>`).join("")}</ul>${c.note ? `<p style="font-size:14px;color:var(--beton)">${esc(c.note)}</p>` : ""}<p class="mot">Un miroir pour se raconter, pas un moteur de décision.</p></section>`;
    /* roue des domaines : l'arc se remplit jusqu'au prochain niveau */
    const pol = (a, r) => [500 + Math.cos(a) * r, 500 + Math.sin(a) * r],
      arc = (a, b, r) => {
        const [x1, y1] = pol(a, r),
          [x2, y2] = pol(b, r);
        return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      },
      pas = (Math.PI * 2) / DOM.length,
      j = 0.045;
    let svg =
        '<circle cx="500" cy="500" r="462" fill="none" stroke="#93a1b8" stroke-opacity=".22" stroke-dasharray="2 9"/><circle cx="500" cy="500" r="316" fill="none" stroke="#eab04c" stroke-opacity=".35" stroke-dasharray="3 7"/>',
      ax = "";
    DOM.forEach((d, i) => {
      const n = niv(xpDom(d.id), 60),
        a = -Math.PI / 2 + i * pas,
        A = a - pas / 2 + j,
        B = a + pas / 2 - j,
        [ex, ey] = [50 + Math.cos(a) * 42, 50 + Math.sin(a) * 42],
        vif = tous().some((q) => dans(q, d.id) && etat(q) === "dispo");
      svg += `<path d="${arc(A, B, 346)}" fill="none" stroke="#2c4166" stroke-width="20"/>${n.p > 0.001 ? `<path d="${arc(A, A + (B - A) * n.p, 346)}" fill="none" stroke="#eab04c" stroke-width="20"/>` : ""}`;
      {
        const col = xpDom(d.id) > 0 ? "#eab04c" : vif ? "#efe3cb" : "#5c7196",
          ca = Math.cos(a),
          sa = Math.sin(a);
        [-13, 0, 13].forEach((o, k) => {
          const p = (r, w = o) =>
            `${(500 + ca * r - sa * w).toFixed(1)} ${(500 + sa * r + ca * w).toFixed(1)}`;
          svg += `<path d="M${p(362)}L${p(k === 1 ? 380 : 372)}L${p(k === 1 ? 396 : 386, k === 1 ? 0 : o * 2)}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity="${vif || xpDom(d.id) > 0 ? 0.95 : 0.6}"/>${k === 1 ? "" : `<circle cx="${p(389, o * 2).split(" ")[0]}" cy="${p(389, o * 2).split(" ")[1]}" r="4.6" fill="#14223a" stroke="${col}" stroke-width="2.6"/>`}`;
        });
      }
      for (let k = 1; k < Math.min(n.l, 6); k++) {
        const [px, py] = pol(a + (k - (Math.min(n.l, 6) - 1) / 2 - 0.5) * 0.05, 372);
        svg += `<rect x="${px - 5}" y="${py - 5}" width="10" height="10" fill="#eab04c" transform="rotate(45 ${px} ${py})"/>`;
      }
      ax += `<button class="ax${vif ? " vif" : ""}${Math.sin(a) < -0.25 ? " haut" : ""}" type="button" data-dom="${d.id}" style="left:${ex.toFixed(2)}%;top:${ey.toFixed(2)}%" aria-label="${esc(d.n)} ${n.l} : niveau du domaine. Ouvrir l’arbre."><i class="ti ti-${d.i}" aria-hidden="true"></i><span class="lb"><span>${esc(d.n)}</span> <small>${n.l}</small></span></button>`;
    });
    $("roue").innerHTML =
      `<svg viewBox="0 0 1000 1000" aria-hidden="true">${svg}</svg><span class="soleil"></span><span class="papier" style="--m:${esc(forme(97))}"><img src="/coulisses/boussole/images/hd/core.webp" alt="Le héros sur un sommet, une boussole dans le ciel"></span><span class="pc-tag">${esc((c.chemin || "").split(":").pop().trim() || "Héros")}, niveau ${v.l}</span>${ax}`;
    const E = exploits();
    $("pc-d").innerHTML =
      `<div class="tete-pan">Exploits<b>${E.filter((e) => e.ok).length}/${E.length}</b></div><ul class="exp">${E.sort(
        (a, b) => b.ok - a.ok,
      )
        .map(
          (e) =>
            `<li><button class="xe${e.ok ? " ok" : ""}" type="button" data-exploit="${e.x}"><i class="ti ti-${e.i}" aria-hidden="true"></i><span class="rx"><b>${e.t}</b> <small>${e.s}</small></span> <em>${e.ok ? "Obtenu" : `${fmt(e.v)}/${e.m}`}</em></button></li>`,
        )
        .join("")}</ul>`;
  }

  /* ---------- Journal : carnet de quêtes ---------- */
  const plat = (t) =>
    String(t || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const dansFiltre = (n, f) =>
    f === "tout" ||
    (f === "boss"
      ? n.k === "b"
      : etat(n) === f && (f === "fait" || n.k !== "b" || f === "dispo" || f === "verrou"));
  function jliste() {
    const q = plat(S.q.trim()),
      ok = (n) =>
        dansFiltre(n, S.filtre) &&
        (!q || plat(n.t + " " + (n.note || "") + " " + (domOf(n.d)?.n || "")).includes(q)),
      r = (e) => ["dispo", "verrou", "fait"].indexOf(e);
    return DOM.filter((d) => !S.fdom || S.fdom === d.id)
      .map((d) => ({
        d,
        l: tous()
          .filter((n) => (S.fdom ? dans(n, d.id) : n.d === d.id) && ok(n))
          .sort(
            (a, b) =>
              r(etat(a)) - r(etat(b)) ||
              (a.k === "b") - (b.k === "b") ||
              (a.quand || "9999").localeCompare(b.quand || "9999") ||
              ordre(a, b),
          ),
      }))
      .filter((g) => g.l.length);
  }
  function journal() {
    const base = tous().filter((n) => !S.fdom || dans(n, S.fdom)),
      foc = document.activeElement?.dataset?.jq;
    $("filtre").innerHTML = FILTRES.map(
      ([k, t]) =>
        `<button type="button" data-filtre="${k}" aria-pressed="${S.filtre === k}">${t}<b>${base.filter((n) => dansFiltre(n, k)).length}</b></button>`,
    ).join("");
    const st = $("chap").scrollLeft,
      chapt = (id, ic, n, m) =>
        `<button type="button" data-chap="${id}" aria-pressed="${S.fdom === id}"><i class="ti ti-${ic}" aria-hidden="true"></i><span>${n}</span><small>${m.some((z) => etat(z) === "dispo") ? '<i class="pt"></i>' : ""}${m.filter(fait).length}/${m.length}</small></button>`;
    $("chap").innerHTML =
      chapt("", "compass", "Tous", tous()) +
      DOM.map((d) =>
        chapt(
          d.id,
          d.i,
          esc(d.n),
          tous().filter((n) => dans(n, d.id)),
        ),
      ).join("");
    $("chap").scrollLeft = st;
    const g = jliste(),
      plats = g.flatMap((x) => x.l),
      L = $("liste-journal");
    if (!plats.some((n) => n.id === S.jsel)) S.jsel = !MOB() && plats[0] ? plats[0].id : null;
    if (!S.ok) L.innerHTML = '<div class="jr-vide">Chargement des quêtes…</div>';
    else if (!plats.length)
      L.innerHTML = `<div class="jr-vide"><p>${tous().length ? "Aucune quête ici pour l’instant." : "Ton carnet est vide."}</p>${tous().length ? '<button class="btn" type="button" data-raz>Tout afficher</button>' : ""}<button class="btn or" type="button" data-nouveau="${S.fdom}">Écrire une quête</button></div>`;
    else
      L.innerHTML =
        `<i class="curseur" id="curseur" aria-hidden="true"></i>` +
        g
          .map(({ d, l }) => {
            const m = tous().filter((n) => dans(n, d.id));
            return `<div class="jch"><span>${String(DOM.indexOf(d) + 1).padStart(2, "0")}</span><b>${esc(d.n)}</b><small>${m.filter(fait).length} sur ${m.length} acquises</small></div>${l
              .map((n) => {
                const e = echeance(n.quand),
                  et = etat(n);
                return `<button class="jq ${et}" type="button" data-jq="${n.id}"${n.id === S.jsel ? ' aria-current="true"' : ""}>${marque(n)}<span><span class="n">${suiviQ()?.id === n.id ? '<i class="ti ti-compass" title="Quête suivie"></i>' : ""}${esc(n.t)}</span><small><span>${n.k === "b" ? `Boss ${HZ[n.h || "ct"][0].toLowerCase()}` : SZ[n.s || "r"][0][0].toUpperCase() + SZ[n.s || "r"][0].slice(1)}</span>${et === "verrou" ? `<span>${pres(n).filter((p) => !fait(p)).length} prérequis à lever</span>` : et === "fait" ? "<span>Acquise</span>" : ""}${e && et !== "fait" ? `<em class="${e.tard ? "tard" : ""}">${e.t}</em>` : ""}${n.prop ? "<span>proposition</span>" : ""}</small></span><span class="x">${fmt(xpDe(n))}<small>XP</small></span></button>`;
              })
              .join("")}`;
          })
          .join("");
    if (foc) document.querySelector(`[data-jq="${foc}"]`)?.focus({ preventScroll: true });
    curseur(false);
    parchemin();
  }
  let curPos = null;
  function curseur(anime) {
    const c = $("curseur"),
      a = document.querySelector(".jq[aria-current]");
    if (!c) return;
    if (!a) {
      c.style.opacity = 0;
      return;
    }
    c.style.opacity = 1;
    const p = { y: a.offsetTop, height: a.offsetHeight },
      de = curPos;
    curPos = p;
    if (anime && de && G && !RM())
      G.fromTo(c, de, { ...p, duration: 0.22, ease: "power3.out", overwrite: true });
    else {
      c.style.transform = `translateY(${p.y}px)`;
      c.style.height = p.height + "px";
    }
  }
  function parchemin() {
    const el = $("parch"),
      n = S.jsel && parId(S.jsel);
    if (!el.style.getPropertyValue("--p")) {
      el.style.setProperty("--p", papier(5));
      el.style.setProperty("--pi", papier(11, 400, 180, 5));
    }
    if (!n) {
      el.classList.remove("ouverte");
      el.innerHTML =
        '<div class="parch-c" style="place-content:center;text-align:center"><p>Choisis une quête dans le carnet.</p></div>';
      return;
    }
    const ps = pres(n),
      ss = succ(n.id),
      e = etat(n),
      ec = echeance(n.quand),
      d = domOf(n.d),
      suiv = S.suivi === n.id;
    const li = (p) =>
      `<li class="${fait(p) ? "ok" : ""}"><button type="button" data-jq="${p.id}"><i class="ti ti-${fait(p) ? "square-check" : p.k === "b" ? icone(p) : etat(p) === "verrou" ? "lock" : "circle-dot"}" aria-hidden="true"></i>${esc(p.t)}</button></li>`;
    el.innerHTML = `<button class="parch-x" type="button" data-ferme-parch aria-label="Fermer la quête"><i class="ti ti-x" aria-hidden="true"></i></button><div class="parch-c" data-lenis-prevent><figure><img src="/coulisses/boussole/images/hd/${n.d}.webp" alt=""></figure><h3>${esc(n.t)}</h3><div class="sous"><span class="puce ${e}">${libEtat(n)}</span>${n.prop ? '<span class="puce prop">Proposition</span>' : ""}${ec && e !== "fait" ? `<span class="puce${ec.tard ? " tard" : ""}" ${ec.tard ? "" : 'style="background:#c9b792"'}>${ec.t}</span>` : ""}<span>${esc(d?.n || "")}</span></div>${n.note ? `<p>${esc(n.note)}</p>` : ""}
    <div class="gain-l"><b>+${fmt(xpDe(n))}</b><span>XP pour ${esc(d?.n || "")}<br>et Cheikh Core</span></div>
    ${ps.length ? `<h4>${n.k === "b" ? "Boucliers à briser" : "Avant de commencer"}</h4><ul>${ps.map(li).join("")}</ul>` : ""}${ss.length ? `<h4>Ouvre la voie à</h4><ul>${ss.map(li).join("")}</ul>` : ""}</div>
    <div class="pied-p"><div class="duo-p">${e === "fait" ? `<button class="btn" type="button" data-coche="${n.id}">Rouvrir la quête</button>` : e === "dispo" ? `<button class="btn or" type="button" data-coche="${n.id}"><kbd>A</kbd>${n.k === "b" ? "Affronter" : "Acquérir la quête"}</button>` : `<button class="btn" type="button" data-suivante="${n.id}">Ce qui bloque</button>`}${n.prop ? `<button class="btn or" type="button" data-valide="${n.id}">Valider</button>` : ""}</div><button class="btn" type="button" data-ouvre="${n.id}" data-dom="${n.d}" aria-label="Voir l’arbre">Arbre</button>${e === "fait" ? "" : `<button class="btn" type="button" data-suivre="${n.id}" aria-pressed="${suiv}">${suiv ? "Suivie" : "Suivre"}</button>`}<button class="btn" type="button" data-edite="${n.id}">Modifier</button></div>`;
  }
  function choisirQuete(id, clavier) {
    const n = parId(id);
    if (!n) return;
    const visible = document.querySelector(`.jq[data-jq="${id}"]`);
    S.jsel = id;
    son("choix");
    if (!visible) {
      S.filtre = "tout";
      S.q = "";
      $("cherche").value = "";
      if (S.fdom && !dans(n, S.fdom)) S.fdom = n.d;
      journal();
    } else {
      document
        .querySelectorAll(".jq[aria-current]")
        .forEach((b) => b.removeAttribute("aria-current"));
      visible.setAttribute("aria-current", "true");
      curseur(true);
      parchemin();
    }
    const b = document.querySelector(`.jq[data-jq="${id}"]`);
    if (!MOB()) b?.scrollIntoView({ block: "nearest" });
    if (clavier) b?.focus({ preventScroll: true });
    if (MOB()) {
      if (!clavier) $("parch").classList.add("ouverte");
    } else {
      $("parch").querySelector(".parch-c").scrollTop = 0;
      apparait("#parch .parch-c > *", { y: 10 }, 0.025, 0, 0.25);
    }
  }

  /* ---------- Arbre façon HUD d'action-aventure ---------- */
  const GX = 104,
    GY = 100,
    PAD = 230;
  function plan(d) {
    const membres = tous().filter((n) => dans(n, d)),
      ids = new Set(membres.map((n) => n.id));
    const zm = {},
      zone = (n, pile = new Set()) => {
        if (zm[n.id] != null) return zm[n.id];
        if (n.k === "b" || n.k === "g") return (zm[n.id] = ZI[n.h || "ct"]);
        if (pile.has(n.id)) return 0;
        pile.add(n.id);
        let z = n.s === "p" ? 1 : 0;
        for (const s of succ(n.id)) z = Math.min(z, zone(s, pile));
        return (zm[n.id] = z);
      };
    const rm = {},
      rang2 = (n, pile = new Set()) => {
        if (rm[n.id] != null) return rm[n.id];
        if (pile.has(n.id)) return 0;
        pile.add(n.id);
        let r = 0;
        for (const p of pres(n))
          if (ids.has(p.id) && p.k !== "b" && zone(p) === zone(n))
            r = Math.max(r, rang2(p, pile) + 1);
        return (rm[n.id] = r);
      };
    const pm = {},
      pese = (n) => pm[n.id] ?? (pm[n.id] = [...desc(n.id)].filter((x) => ids.has(x)).length);
    const ghosts = HOR.filter((h) => !membres.some((n) => n.k === "b" && (n.h || "ct") === h)).map(
      (h) => ({ id: "ghost-" + h, k: "g", h, d, t: `${HZ[h][0]} à définir`, pre: [] }),
    );
    const pos = {},
      bandes = [];
    const ligne = (liste, y) => {
      const avec = [],
        sans = [];
      liste.forEach((n) => {
        const ps = (n.k === "g" ? [] : pres(n)).filter((p) => pos[p.id]);
        (ps.length ? avec : sans).push({
          n,
          v: ps.length ? ps.reduce((s, p) => s + pos[p.id].x, 0) / ps.length : null,
        });
      });
      const pris = avec.map((t) => t.v);
      sans.sort((a, b) => pese(b.n) - pese(a.n) || ordre(a.n, b.n));
      let k = 0;
      sans.forEach((t) => {
        let x;
        do {
          const m = Math.ceil(k / 2) * (k % 2 ? 1 : -1);
          x = m * GX;
          k++;
        } while (pris.some((p) => Math.abs(p - x) < GX * 0.6) && k < 99);
        t.v = x;
        pris.push(x);
      });
      const tri = [...avec, ...sans].sort((a, b) => a.v - b.v || ordre(a.n, b.n));
      let xs = tri.map((t) => t.v);
      for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + GX);
      const md = tri.reduce((s, t) => s + t.v, 0) / tri.length,
        mx = xs.reduce((s, x) => s + x, 0) / xs.length;
      xs = xs.map((x) => x + (md - mx));
      tri.forEach((t, i) => {
        pos[t.n.id] = { x: xs[i], y };
      });
    };
    let y = 0;
    for (const z of [0, 1, 2]) {
      const qz = membres.filter((n) => n.k !== "b" && zone(n) === z),
        y0 = y;
      for (const k of [...new Set(qz.map((n) => rang2(n)))].sort((a, b) => a - b)) {
        let reste = qz.filter((n) => rang2(n) === k).sort(ordre);
        while (reste.length) {
          ligne(reste.slice(0, 8), y);
          y -= GY;
          reste = reste.slice(8);
        }
      }
      const h = HOR[z],
        bz = [
          ...membres.filter((n) => n.k === "b" && (n.h || "ct") === h),
          ...ghosts.filter((g) => g.h === h),
        ];
      ligne(bz, y);
      bandes.push({ h, y: y, bas: y0 });
      y -= GY + 36;
    }
    const ext = [];
    for (const n of membres)
      for (const p of pres(n))
        if (!ids.has(p.id) && !ext.some((e) => e.id === p.id)) {
          ext.push(p);
          const dep = pos[n.id];
          let x = dep.x - GX * 1.1,
            yy = dep.y;
          while (
            Object.values(pos).some(
              (q) => Math.abs(q.x - x) < GX * 0.7 && Math.abs(q.y - yy) < GY * 0.6,
            )
          )
            x -= GX * 0.8;
          pos[p.id] = { x, y: yy };
        }
    const P = Object.values(pos),
      minX = Math.min(...P.map((p) => p.x)) - PAD,
      maxX = Math.max(...P.map((p) => p.x)) + 60,
      minY = Math.min(...P.map((p) => p.y)) - 90,
      maxY = Math.max(...P.map((p) => p.y)) + 90;
    for (const k in pos) {
      pos[k].x -= minX;
      pos[k].y -= minY;
    }
    bandes.forEach((b) => {
      b.y -= minY;
      b.bas -= minY;
    });
    return { membres, ghosts, ext, pos, bandes, w: maxX - minX, h: maxY - minY, x0: PAD - 72 };
  }
  const oct = (a, b) => {
    const dx = b.x - a.x,
      dy = a.y - b.y;
    if (dy <= 1 || Math.abs(dx) < 1) return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    const s = Math.sign(dx),
      adx = Math.abs(dx);
    if (adx <= dy) {
      const v = (dy - adx) / 2;
      return `M${a.x} ${a.y}V${a.y - v}L${b.x} ${a.y - v - adx}V${b.y}`;
    }
    return `M${a.x} ${a.y}L${a.x + (s * dy) / 2} ${a.y - dy / 2}H${b.x - (s * dy) / 2}L${b.x} ${b.y}`;
  };
  let PL = null;
  const VUES =
    new Map(); /* revenir dans un domaine retrouve son cadrage et sa sélection (Glide p17) */
  const memoVue = () => {
    if (S.dom && PL?.dom === S.dom) VUES.set(S.dom, { x: V.x, y: V.y, k: V.k, sel: S.sel });
  };
  function arbre(intro) {
    const d = domOf(S.dom);
    if (!d) return;
    PL = plan(d.id);
    PL.dom = d.id;
    const { membres, ghosts, ext, pos, bandes, w, h, x0 } = PL;
    fond(d.id);
    const svg = $("liens"),
      monde = $("monde");
    monde.style.width = w + "px";
    monde.style.height = h + "px";
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let s = "";
    bandes.forEach((b, i) => {
      if (i)
        s += `<line class="zone-l" x1="0" x2="${w}" y1="${b.bas + GY * 0.5}" y2="${b.bas + GY * 0.5}"/>`;
      s += `<text class="bande-h" text-anchor="end" x="${x0}" y="${b.y + 5}">${HZ[b.h][0].toUpperCase()}<tspan x="${x0}" dy="20">${HZ[b.h][1].toUpperCase()}</tspan></text>`;
    });
    for (const n of membres)
      for (const p of pres(n))
        if (pos[p.id])
          s += `<path class="lien${fait(p) ? " or" : ""}" data-de="${esc(p.id)}" d="${oct(pos[p.id], pos[n.id])}"/>`;
    ghosts.forEach((g) => {
      const prev = membres.find((n) => n.k === "b" && ZI[n.h || "ct"] === ZI[g.h] - 1);
      if (prev)
        s += `<path class="lien" style="stroke-dasharray:4 8" d="${oct(pos[prev.id], pos[g.id])}"/>`;
    });
    /* via au milieu de chaque lien, et des racines sous les quêtes de départ */
    for (const n of membres)
      for (const p of pres(n))
        if (pos[p.id]) {
          const a = pos[p.id],
            b = pos[n.id];
          s += `<circle class="via${fait(p) ? " or" : ""}" cx="${(a.x + b.x) / 2}" cy="${(a.y + b.y) / 2}" r="5"/>`;
        }
    const bas = Math.max(...membres.map((n) => pos[n.id].y));
    membres
      .filter((n) => pos[n.id].y === bas)
      .forEach((n, i) => {
        const { x, y } = pos[n.id],
          e = etat(n),
          l = 30 + ((i * 37) % 3) * 9,
          g = 15 + ((i * 53) % 4) * 5,
          D = [
            [0, l + 24 + (i % 3) * 11],
            [-g, l + 4],
            [g, l + 15],
          ];
        D.forEach(([dx, q], j) => {
          const y1 = y + 33,
            ey = y1 + q + (j ? 20 : 0);
          s += `<path class="rac ${e}" d="M${x} ${y1}V${(j ? ey - Math.abs(dx) - 14 : ey).toFixed(1)}${j ? `L${x + dx} ${ey - 14}V${ey}` : ""}"/><circle class="rac-n ${e}" cx="${x + dx}" cy="${ey + 4}" r="4"/>`;
        });
      });
    svg.innerHTML = s;
    $("bandes-m").innerHTML = bandes
      .map(
        (b) =>
          `<span data-y="${b.y}">${HZ[b.h][0].toUpperCase()}<small>${HZ[b.h][1]}</small></span>`,
      )
      .join("");
    const nd = (n, t) => {
      const p = pos[n.id],
        e = t === "g" ? "ghost" : etat(n),
        sel = S.sel === n.id ? " sel" : "";
      const ic = t === "g" ? "plus" : t === "e" ? domOf(n.d)?.i || "link" : icone(n);
      const cls =
        t === "g"
          ? "nd boss ghost"
          : t === "e"
            ? `nd ext ${e}`
            : `nd ${n.k === "b" ? "boss " : ""}${e}${n.prop ? " prop" : ""}`;
      const lb =
        t === "g"
          ? `<span class="lb doux">${HZ[n.h][0]} à définir</span>`
          : t === "e"
            ? `<span class="lb doux">${esc(domOf(n.d)?.n || "")}</span>`
            : n.k === "b"
              ? `<span class="lb${e === "verrou" ? " doux" : ""}">${esc(n.t.length > 34 ? n.t.slice(0, 33) + "…" : n.t)}</span>`
              : "";
      const nom = t === "g" ? n.t : t === "e" ? `${n.t}, autre domaine` : `${n.t}, ${libEtat(n)}`;
      return `<button class="${cls}${sel}" type="button" data-noeud="${esc(n.id)}" data-type="${t}" data-y="${p.y}" style="left:${p.x}px;top:${p.y}px" aria-label="${esc(nom)}"><span class="hit" aria-hidden="true"></span><i class="ti ti-${ic}" aria-hidden="true"></i>${e === "verrou" && t !== "e" && n.k !== "b" ? '<span class="cad"><i class="ti ti-lock" aria-hidden="true"></i></span>' : ""}${lb}</button>`;
    };
    $("noeuds").innerHTML = [
      ...membres.map((n) => nd(n, "m")),
      ...ghosts.map((g) => nd(g, "g")),
      ...ext.map((e) => nd(e, "e")),
    ].join("");
    hud(d, membres);
    fiche();
    if (intro) {
      const m = VUES.get(d.id);
      if (m) {
        Object.assign(V, { x: m.x, y: m.y, k: m.k });
        appliquer();
      } else cadrer(false);
      if (S.sel && !m) voir(S.sel);
      animerIntro();
    } else appliquer();
    if (S.flash) {
      flash(S.flash);
      S.flash = null;
    }
  }
  function hud(d, membres) {
    const f = membres.filter(fait).length,
      dispo = membres.filter((n) => etat(n) === "dispo").length,
      v = niv(xpDom(d.id), 60);
    $("ac-titre").textContent = `Arbre de compétences : ${d.n}`;
    $("ac-onglets").innerHTML = DOM.map((x) => {
      const dd = tous().filter((n) => dans(n, x.id) && etat(n) === "dispo").length;
      return `<button type="button" data-onglet="${x.id}" aria-current="${x.id === d.id}">${dd ? '<i class="pt" aria-hidden="true"></i>' : ""}${esc(x.n)}</button>`;
    }).join("");
    const tabs = $("ac-onglets"),
      cur = tabs.querySelector("[aria-current=true]");
    if (cur) tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2;
    $("embleme").innerHTML =
      `<div class="anneaux"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="72" fill="none" stroke="#93a1b8" stroke-opacity=".4" stroke-width="1" stroke-dasharray="1 5"/><circle cx="75" cy="75" r="64" fill="none" stroke="#93a1b8" stroke-opacity=".35" stroke-width="1"/><circle cx="75" cy="75" r="57" fill="none" stroke="#eab04c" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="2 3"/><path d="M75 3v8M75 139v8M3 75h8M139 75h8" stroke="#eab04c" stroke-width="1.5"/></svg><img src="/coulisses/boussole/images/${d.id}.webp" alt=""></div><div><b>${esc(d.n)}</b><span>${f}/${membres.length} synchronisé${f > 1 ? "s" : ""}</span><small>Niveau ${v.l} · ${fmt(xpDom(d.id))} XP</small></div>`;
    $("ac-bas").innerHTML =
      `<div class="pts"><b>${dispo}</b><span>${dispo > 1 ? "QUÊTES DISPONIBLES" : "QUÊTE DISPONIBLE"}</span></div><div class="niv">${bouclier(v.l, 44)}<span class="barre" role="img" aria-label="Niveau ${v.l}"><i style="width:${Math.round(v.p * 100)}%"></i></span><small>${fmt(xpDom(d.id))} / ${fmt(v.b)}</small></div>`;
  }
  function fiche(previsu) {
    const d = domOf(S.dom),
      el = $("fiche"),
      id = previsu || S.sel;
    if (!id) {
      const ms = tous().filter((n) => dans(n, d.id)),
        pro = ms.filter((n) => etat(n) === "dispo").slice(0, 5);
      el.innerHTML = `<div class="corps"><h3>${esc(d.n)}</h3><div class="meta">${ms.length ? `${ms.length} nœuds · ${ms.filter((n) => n.k === "b").length} boss` : "Zone à explorer"}</div><figure><img src="/coulisses/boussole/images/hd/${d.id}.webp" alt=""></figure>${pro.length ? `<h4>À acquérir maintenant</h4><ul>${pro.map((n) => `<li><button type="button" data-sel="${n.id}"><i class="ti ti-${icone(n)}" aria-hidden="true"></i>${esc(n.t)}</button></li>`).join("")}</ul>` : `<p>${ms.length ? "Rien de disponible : termine des prérequis ou ajoute une quête." : "Aucune quête. Commence par tes boss à 3 mois, 1 an et 3 ans, puis ajoute les quêtes qui y mènent."}</p>`}<p style="color:var(--brume);font-size:13px">Glisse pour te déplacer, molette pour zoomer.</p></div>`;
      return;
    }
    if (id.startsWith("ghost-")) {
      const h = id.slice(6);
      el.innerHTML = `<button class="fiche-x" type="button" data-ferme-fiche aria-label="Fermer la fiche"><i class="ti ti-x" aria-hidden="true"></i></button><div class="corps"><h3>Boss ${HZ[h][0].toLowerCase()}</h3><div class="meta"><span class="puce verrou">À définir</span>${HZ[h][1]}</div><p>Quel résultat, dans ${HZ[h][1]}, prouverait que ce domaine a vraiment avancé ?</p></div><div class="pied"><button class="acquerir" type="button" data-nouveau="${d.id}" data-h="${h}"><kbd>+</kbd>Définir ce boss</button></div>`;
      return;
    }
    const n = parId(id);
    if (!n) {
      S.sel = null;
      return fiche();
    }
    const ps = pres(n),
      ss = succ(n.id),
      externe = !dans(n, d.id),
      dm = domOf(n.d);
    const li = (x) =>
      `<li><button type="button" data-sel="${x.id}" data-dom="${dans(x, d.id) ? d.id : x.d}"><i class="ti ${x.k === "b" ? "ti-" + icone(x) : ICO[etat(x)]}" aria-hidden="true"></i>${esc(x.t)}${dans(x, d.id) ? "" : ` <small style="color:var(--brume)">(${esc(domOf(x.d)?.n || "")})</small>`}</button></li>`;
    const act = fait(n)
      ? `<button class="acquerir rouvrir" type="button" data-coche="${n.id}"><kbd>A</kbd>Rouvrir</button>`
      : verrou(n)
        ? `<span class="verrou-txt">Verrouillée : ${((r) => (r.length > 2 ? `${r.length} prérequis à acquérir` : `termine d’abord ${esc(r.map((p) => p.t).join(", "))}`))(ps.filter((p) => !fait(p)))}.</span>`
        : `<button class="acquerir" type="button" data-coche="${n.id}"><kbd>A</kbd>${n.k === "b" ? "Vaincre" : "Acquérir"} · +${fmt(xpDe(n))} XP</button>`;
    el.innerHTML = `<button class="fiche-x" type="button" data-ferme-fiche aria-label="Fermer la fiche"><i class="ti ti-x" aria-hidden="true"></i></button><div class="corps"><h3>${esc(n.t)}</h3><div class="meta"><span class="puce ${etat(n)}">${libEtat(n)}</span>${n.prop ? '<span class="puce prop">Proposition</span>' : ""}<span>${meta(n)}</span>${n.quand ? `<span>échéance ${dateFr(n.quand)}</span>` : ""}${externe ? `<span>${esc(dm?.n || "")}</span>` : ""}</div>${n.note ? `<p>${esc(n.note)}</p>` : ""}<figure><img src="/coulisses/boussole/images/hd/${n.d}.webp" alt=""></figure>${ps.length ? `<h4>Prérequis</h4><ul>${ps.map(li).join("")}</ul>` : ""}${ss.length ? `<h4>Débloque</h4><ul>${ss.map(li).join("")}</ul>` : ""}</div><div class="pied">${act}${previsu ? "" : `<button class="petit" type="button" data-edite="${n.id}"><i class="ti ti-pencil" aria-hidden="true"></i>Modifier</button>${fait(n) ? "" : `<button class="petit" type="button" data-suivre="${n.id}"><i class="ti ti-compass" aria-hidden="true"></i>${S.suivi === n.id ? "Ne plus suivre" : "Suivre"}</button>`}${n.prop ? `<button class="petit" type="button" data-valide="${n.id}">Valider</button>` : ""}${externe ? `<button class="petit" type="button" data-va="${n.d}" data-sel2="${n.id}">Aller au domaine</button>` : ""}`}</div>`;
  }
  function selectionner(id) {
    S.sel = id;
    document
      .querySelectorAll("#noeuds .nd")
      .forEach((b) => b.classList.toggle("sel", b.dataset.noeud === id));
    fiche();
    if (MOB()) $("fiche").classList.toggle("ouverte", !!id);
    if (id) voir(id);
    aide();
  }
  /* Garde le nœud choisi visible : au-dessus de la fiche sur mobile, dans la zone libre sur ordinateur */
  function voir(id) {
    const p = PL?.pos[id];
    if (!p) return;
    const pl = $("plateau"),
      W = pl.clientWidth,
      H = pl.clientHeight,
      mob = MOB(),
      k = V.k;
    const z = mob
      ? { l: 20, r: W - 20, t: 80, b: H - $("fiche").offsetHeight - 30 }
      : { l: 280, r: W - 430, t: 40, b: H - 160 };
    const sx = V.x + p.x * k,
      sy = V.y + p.y * k;
    if (!mob && sx > z.l && sx < z.r && sy > z.t && sy < z.b) return;
    const cible = {
      x: V.x + ((z.l + z.r) / 2 - sx),
      y: V.y + (Math.max(z.t + 40, (z.t + z.b) / 2) - sy),
    };
    if (G && !RM()) G.to(V, { ...cible, duration: 0.55, ease: "power3.out", onUpdate: appliquer });
    else {
      Object.assign(V, cible);
      appliquer();
    }
  }
  /* Vue : glisser, zoomer, cadrer */
  const borne = (v, m) => Math.max(-m, Math.min(m, v));
  const appliquer = () => {
    $("monde").style.transform = `translate(${V.x}px,${V.y}px) scale(${V.k})`;
    $("monde").style.setProperty("--k", V.k);
    $("ac-fond").style.transform =
      `translate3d(${borne(V.x * 0.03, 40)}px,${borne(V.y * 0.03, 40)}px,0)`;
    for (const c of $("bandes-m").children)
      c.style.transform = `translateY(${V.y + c.dataset.y * V.k - 30}px)`;
  };
  /* Image du domaine en fond, discrète : monochrome, teintée nuit, fondu au changement de domaine */
  let fondDom = null;
  function fond(d) {
    if (fondDom === d) return;
    fondDom = d;
    const box = $("ac-fond"),
      img = new Image(),
      vieux = [...box.children];
    img.src = `/coulisses/boussole/images/hd/${d}.webp`;
    img.alt = "";
    img.decoding = "async";
    box.appendChild(img);
    if (G && !RM()) {
      G.fromTo(
        img,
        { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, duration: 1.4, ease: "power2.out" },
      );
      vieux.forEach((v) => G.to(v, { opacity: 0, duration: 0.9, onComplete: () => v.remove() }));
    } else vieux.forEach((v) => v.remove());
  }
  const memo = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
  };
  function basculeFond(on) {
    $("arbre").classList.toggle("sans-fond", !on);
    $("z-fond").setAttribute("aria-pressed", String(on));
    $("z-fond").title = on ? "Masquer l’image de fond" : "Afficher l’image de fond";
  }
  basculeFond(memo.get("boussole-fond") !== "0");
  function cadrer(anim = true, tout = false) {
    if (!PL) return;
    const pl = $("plateau"),
      W = pl.clientWidth,
      H = pl.clientHeight,
      mob = MOB();
    const L = mob ? 6 : 230,
      R = mob ? W - 6 : W - 420,
      T = mob ? 150 : 96,
      B = mob ? H - 96 : H - 150;
    const k = Math.max(
      tout ? 0.3 : mob ? 0.6 : 0.72,
      Math.min(1.05, (R - L) / PL.w, (B - T) / PL.h),
    );
    /* Trop haut pour l'écran : on montre le bas (court terme), le reste se découvre en glissant */
    /* Plus large que l'écran : sur ordinateur on cale à gauche pour garder les repères de zone lisibles */
    const cible = {
      k,
      x: !mob && PL.w * k > R - L ? L : L + (R - L - PL.w * k) / 2,
      y: PL.h * k > B - T ? B - PL.h * k : T + (B - T - PL.h * k) / 2,
    };
    if (anim && G && !RM())
      G.to(V, { ...cible, duration: 0.7, ease: "power3.inOut", onUpdate: appliquer });
    else {
      Object.assign(V, cible);
      appliquer();
    }
  }
  function zoomer(f, cx, cy) {
    const pl = $("plateau").getBoundingClientRect();
    cx ??= pl.width / 2;
    cy ??= pl.height / 2;
    const k = Math.max(0.3, Math.min(2.2, V.k * f)),
      r = k / V.k;
    const cible = { k, x: cx - (cx - V.x) * r, y: cy - (cy - V.y) * r };
    if (G && !RM()) G.to(V, { ...cible, duration: 0.35, ease: "power2.out", onUpdate: appliquer });
    else {
      Object.assign(V, cible);
      appliquer();
    }
  }
  (() => {
    const pl = $("plateau"),
      pts = new Map();
    let base = null,
      dep = null,
      ech = [],
      bouge = false;
    /* Le doigt peut se poser n'importe où, même sur une quête : au-delà de 8 px c'est un déplacement, en deçà c'est un appui */
    const garder = (c) => {
      if (!PL) return c;
      const k = c.k ?? V.k,
        W = pl.clientWidth,
        H = pl.clientHeight,
        m = 110;
      return {
        ...c,
        x: Math.max(m - PL.w * k, Math.min(W - m, c.x)),
        y: Math.max(m - PL.h * k, Math.min(H - m, c.y)),
      };
    };
    const depart0 = () => {
      base = { v: { ...V }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) };
    };
    pl.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      if (!pts.size) {
        dep = { x: e.clientX, y: e.clientY, nd: !!e.target.closest(".nd") };
        bouge = false;
        ech = [];
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      depart0();
      G?.killTweensOf(V);
    });
    pl.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId) || !base) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const a = [...pts.values()],
        b0 = [...base.pts.values()];
      if (!bouge) {
        if (a.length < 2 && Math.hypot(e.clientX - dep.x, e.clientY - dep.y) < 8) return;
        bouge = true;
        pl.classList.add("prise");
        depart0();
        pts.forEach((v, id) => {
          try {
            pl.setPointerCapture(id);
          } catch {}
        });
        return;
      }
      if (a.length === 1 && b0.length >= 1) {
        V.x = base.v.x + a[0].x - b0[0].x;
        V.y = base.v.y + a[0].y - b0[0].y;
        const T = performance.now();
        ech.push([T, V.x, V.y]);
        while (ech.length > 2 && T - ech[0][0] > 100) ech.shift();
      } else if (a.length >= 2 && b0.length >= 2) {
        ech = [];
        const d1 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y),
          d0 = Math.hypot(b0[0].x - b0[1].x, b0[0].y - b0[1].y) || 1,
          r = pl.getBoundingClientRect();
        const k = Math.max(0.3, Math.min(2.2, (base.v.k * d1) / d0)),
          mx = (b0[0].x + b0[1].x) / 2 - r.left,
          my = (b0[0].y + b0[1].y) / 2 - r.top;
        V.k = k;
        V.x = mx - ((mx - base.v.x) * k) / base.v.k + (a[0].x + a[1].x - (b0[0].x + b0[1].x)) / 2;
        V.y = my - ((my - base.v.y) * k) / base.v.k + (a[0].y + a[1].y - (b0[0].y + b0[1].y)) / 2;
      }
      appliquer();
    });
    const fin = (e) => {
      if (!pts.delete(e.pointerId)) return;
      depart0();
      if (pts.size) {
        ech = [];
        return;
      }
      pl.classList.remove("prise");
      if (!bouge) {
        if (dep && !dep.nd && e.type === "pointerup" && MOB() && S.sel) selectionner(null);
        return;
      }
      /* élan : l'arbre continue sur sa lancée, et ne se perd jamais hors de l'écran */
      const z = ech[ech.length - 1],
        vif = ech.length > 1 && performance.now() - z[0] < 90,
        dt = vif ? Math.max(8, z[0] - ech[0][0]) : 1,
        vx = vif ? (z[1] - ech[0][1]) / dt : 0,
        vy = vif ? (z[2] - ech[0][2]) / dt : 0,
        but = garder({ x: V.x + vx * 260, y: V.y + vy * 260 });
      if (Math.hypot(but.x - V.x, but.y - V.y) < 2) return;
      if (G && !RM()) G.to(V, { ...but, duration: 0.62, ease: "power3.out", onUpdate: appliquer });
      else {
        Object.assign(V, but);
        appliquer();
      }
    };
    pl.addEventListener("pointerup", fin);
    pl.addEventListener("pointercancel", fin);
    pl.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const r = pl.getBoundingClientRect();
        zoomer(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false },
    );
    pl.addEventListener("mouseover", (e) => {
      const b = e.target.closest(".nd");
      if (!b || matchMedia("(hover:none)").matches || b.dataset.type === "e") return;
      if (b.dataset.noeud !== S.sel) fiche(b.dataset.noeud);
    });
    pl.addEventListener("mouseout", (e) => {
      if (e.target.closest(".nd") && !e.relatedTarget?.closest?.(".nd")) fiche();
    });
  })();
  function animerIntro() {
    if (!G || RM()) return;
    const nds = [...document.querySelectorAll("#noeuds .nd")].sort(
      (a, b) => b.dataset.y - a.dataset.y,
    );
    G.fromTo(
      nds,
      { scale: 0.2, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.55,
        ease: "back.out(1.8)",
        stagger: 0.022,
        delay: 0.2,
        clearProps: "transform,opacity",
      },
    );
    document.querySelectorAll("#liens .lien").forEach((p) => {
      const L = p.getTotalLength();
      if (!L || p.style.strokeDasharray) return;
      G.fromTo(
        p,
        { strokeDasharray: L, strokeDashoffset: L },
        {
          strokeDashoffset: 0,
          duration: 0.9,
          ease: "power2.out",
          delay: 0.35 + Math.random() * 0.3,
          onComplete: () => {
            p.style.strokeDasharray = "";
            p.style.strokeDashoffset = "";
          },
        },
      );
    });
    /* fromTo + overwrite : la valeur d'arrivée est écrite, jamais relue en cours de route */
    const entre = (el, de, delay) =>
      G.fromTo(
        el,
        { ...de, opacity: 0 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.5,
          ease: "power3.out",
          delay,
          overwrite: true,
          clearProps: "transform,translate,rotate,scale,opacity",
        },
      );
    entre("#embleme", { x: -30 }, 0.1);
    if (!MOB()) entre("#fiche", { x: 30 }, 0.12);
    entre("#ac-bas", { y: 24 }, 0.18);
  }
  function flash(id) {
    const b = document.querySelector(`#noeuds .nd[data-noeud="${CSS.escape(id)}"]`);
    if (!b || !G || RM()) return;
    const o = document.createElement("span");
    o.className = "onde";
    b.appendChild(o);
    G.fromTo(
      o,
      { scale: 0.6, opacity: 1 },
      { scale: 2.8, opacity: 0, duration: 1, ease: "power2.out", onComplete: () => o.remove() },
    );
    G.fromTo(
      b,
      { scale: 1.25 },
      { scale: 1, duration: 0.6, ease: "elastic.out(1,.5)", clearProps: "transform" },
    );
    document.querySelectorAll(`#liens .lien[data-de="${CSS.escape(id)}"]`).forEach((p) => {
      const L = p.getTotalLength();
      G.fromTo(
        p,
        { strokeDasharray: L, strokeDashoffset: L },
        {
          strokeDashoffset: 0,
          duration: 0.8,
          ease: "power2.inOut",
          onComplete: () => {
            p.style.strokeDasharray = "";
            p.style.strokeDashoffset = "";
          },
        },
      );
    });
  }
  /* La bulle déchirée de l'affiche s'agrandit jusqu'à couvrir l'écran : ocre, puis crème, puis l'arbre */
  const DENTS = (() => {
    let g = 4711;
    const r = () => (g = (g * 9301 + 49297) % 233280) / 233280 - 0.5;
    return Array.from({ length: 46 }, (_, i) => [
      ((i + r() * 0.5) / 46) * Math.PI * 2,
      1 + r() * 0.11,
    ]);
  })();
  const bulleClip = (x, y, r, k = 0) =>
    "polygon(" +
    DENTS.map(([a, d], i) => {
      const q = DENTS[(i + k) % DENTS.length][1],
        R = (Math.max(0, r) * (d + q)) / 2;
      return `${(x + Math.cos(a) * R).toFixed(1)}px ${(y + Math.sin(a) * R).toFixed(1)}px`;
    }).join(",") +
    ")";
  let iris = null;
  function bulle(a, o, ouvre, fin) {
    const i1 = $("iris1"),
      i2 = $("iris2"),
      R = Math.hypot(Math.max(o.x, innerWidth - o.x), Math.max(o.y, innerHeight - o.y)) * 1.1,
      q = { r: ouvre ? 0 : R };
    iris?.kill();
    i1.classList.add("on");
    i2.classList.add("on");
    const pose = () => {
      const m = Math.min(1, q.r / 160);
      a.style.clipPath = bulleClip(o.x, o.y, q.r);
      i2.style.clipPath = bulleClip(o.x, o.y, q.r + 46 * m, 9);
      i1.style.clipPath = bulleClip(o.x, o.y, q.r + 74 * m, 21);
    };
    pose();
    iris = G.to(q, {
      r: ouvre ? R : 0,
      duration: ouvre ? 0.62 : 0.42,
      ease: ouvre ? "power2.inOut" : "power2.in",
      onUpdate: pose,
      onComplete: () => {
        i1.classList.remove("on");
        i2.classList.remove("on");
        a.style.clipPath = "";
        iris = null;
        fin();
      },
    });
  }
  let fxB = null,
    ferme = false;
  function ouvrirArbre(d, sel, origine) {
    const a = $("arbre"),
      deja = !a.hidden && !ferme;
    S.dom = d;
    S.sel = sel || VUES.get(d)?.sel || null;
    if (sel) VUES.delete(d);
    if (!deja) {
      ferme = false;
      son("ouvre");
      a.hidden = false;
      document.body.style.overflow = "hidden";
      lenis?.stop();
      gar?.marche(false);
      fxA?.stop();
      if (RM() || !G) a.classList.add("ouvert");
      else {
        a.classList.remove("ouvert");
        bulle(a, origine || { x: innerWidth / 2, y: innerHeight / 2 }, true, () => {
          a.classList.add("ouvert");
          orr?.pause?.(true);
        });
      }
      if (!fxB && FX.gl) fxB = FX.braises($("braises"));
      fxB?.start();
      CL.avant = CL.on ? CL.cle : "";
      CL.vu = null;
      CL.el = null;
      setTimeout(() => {
        if (!arbreOuvert() || dlgOuvert()) return;
        if (CL.on) {
          const P = portee();
          document.activeElement?.blur?.();
          poser(depart(P, candidats(P)), true);
        } else {
          $("fermer").focus({ preventScroll: true });
          aide();
        }
      }, 60);
    }
    arbre(true);
    if (MOB()) $("fiche").classList.toggle("ouverte", !!S.sel);
  }
  function fermerArbre() {
    const a = $("arbre");
    if (a.hidden || ferme) return;
    const dom = S.dom;
    const fin = () => {
      ferme = false;
      a.hidden = true;
      a.classList.remove("ouvert");
      a.style.clipPath = "";
      fxB?.stop();
      ambiance();
    };
    memoVue();
    orr?.pause?.(false);
    son("ferme");
    document.body.style.overflow = "";
    lenis?.start();
    S.dom = null;
    S.sel = null;
    $("fiche").classList.remove("ouverte");
    if (location.hash.startsWith("#d-")) history.replaceState(null, "", "#" + S.retour);
    const cible = [
        ...document.querySelectorAll(
          `#vue-${S.vue} [data-dom="${dom}"], #rost [aria-current], .jq[aria-current]`,
        ),
      ].find((e) => {
        const r = e.getBoundingClientRect();
        return r.width && r.bottom > 80 && r.top < innerHeight - 60;
      }),
      r = cible?.getBoundingClientRect();
    if (RM() || !G) fin();
    else {
      ferme = true;
      a.classList.remove("ouvert");
      bulle(
        a,
        r
          ? { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 140) }
          : { x: innerWidth / 2, y: innerHeight / 2 },
        false,
        fin,
      );
    }
    if (S.vue === "boss") boss();
    if (CL.on) {
      CL.vu = null;
      CL.el = null;
      const P = portee();
      poser(
        parCle(CL.avant) || (cible?.isConnected ? cible : null) || depart(P, candidats(P)),
        true,
      );
    } else {
      cible?.focus?.({ preventScroll: true });
      aide();
    }
  }
  /* D'un domaine à l'autre : l'arbre glisse dans le sens du menu */
  function changerDom(id, sel) {
    if (id === S.dom && !sel) return;
    const sens = DOM.findIndex((x) => x.id === id) >= DOM.findIndex((x) => x.id === S.dom) ? 1 : -1,
      pl = $("plateau");
    memoVue();
    if (sel) VUES.delete(id);
    S.dom = id;
    S.sel = sel || VUES.get(id)?.sel || null;
    history.replaceState(null, "", "#d-" + id);
    son("choix");
    document
      .querySelectorAll("#ac-onglets button")
      .forEach((b) => b.setAttribute("aria-current", String(b.dataset.onglet === id)));
    const pose = () => {
      const n = CL.on && !CL.el?.closest?.(".ac-haut");
      arbre(true);
      if (MOB()) $("fiche").classList.toggle("ouverte", !!S.sel);
      if (n) {
        CL.el = null;
        const P = portee();
        document.activeElement?.blur?.();
        poser(depart(P, candidats(P)), true);
      } else aide();
    };
    if (!G || RM()) {
      pose();
      return;
    }
    G.to(pl, {
      x: -70 * sens,
      opacity: 0,
      duration: 0.13,
      ease: "power1.in",
      overwrite: true,
      onComplete: () => {
        pose();
        G.fromTo(
          pl,
          { x: 70 * sens, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.38,
            ease: "power3.out",
            overwrite: true,
            clearProps: "transform,translate,rotate,scale,opacity",
          },
        );
      },
    });
  }

  /* ---------- Écriture : interface optimiste (Glide p3) ---------- */
  let dernier = { x: innerWidth / 2, y: innerHeight / 2, t: 0 };
  addEventListener(
    "pointerdown",
    (e) => {
      dernier = { x: e.clientX, y: e.clientY, t: performance.now() };
    },
    true,
  );
  async function ecrire(id, data, msg) {
    const avant = S.Q[id] ? Object.assign({}, S.Q[id]) : null,
      lvA = niv(xpTot(), 150).l,
      ldA = DOM.map((d) => niv(xpDom(d.id), 60).l);
    if (data === null) delete S.Q[id];
    else S.Q[id] = data;
    tout();
    const lvB = niv(xpTot(), 150).l,
      dUp = DOM.filter((d, i) => niv(xpDom(d.id), 60).l > ldA[i]);
    if (lvB > lvA)
      niveauUp(
        "Cheikh Core",
        lvB,
        rangDe(lvB) !== rangDe(lvA) ? `Nouveau rang : ${rangDe(lvB)}` : "Nouveau palier atteint",
      );
    else if (dUp[0])
      niveauUp(dUp[0].n, niv(xpDom(dUp[0].id), 60).l, "Ce domaine prend de la force");
    S.undo = { id, avant };
    S.refaire = null;
    toast(msg, { label: "Annuler", fn: annuler });
    ecritures++;
    sauve();
    try {
      if (data === null) await store.doc("quetes/" + id).delete();
      else await store.doc("quetes/" + id).set(data);
      return true;
    } catch {
      if (avant) S.Q[id] = avant;
      else delete S.Q[id];
      S.undo = null;
      if (!navigator.onLine) S.refaire = { id, data, msg };
      tout();
      toast(
        navigator.onLine
          ? "L’enregistrement a échoué : la modification est annulée."
          : "Hors ligne : la modification partira au retour du réseau.",
        { label: "Réessayer", fn: () => ecrire(id, data, msg) },
        10000,
      );
      return false;
    } finally {
      ecritures--;
      sauve();
    }
  }
  async function annuler() {
    const u = S.undo;
    if (!u) return;
    S.undo = null;
    const actuel = S.Q[u.id] ? Object.assign({}, S.Q[u.id]) : null;
    if (u.avant) S.Q[u.id] = u.avant;
    else delete S.Q[u.id];
    tout();
    toast("Action annulée.");
    try {
      if (u.avant) await store.doc("quetes/" + u.id).set(u.avant);
      else await store.doc("quetes/" + u.id).delete();
    } catch {
      if (actuel) S.Q[u.id] = actuel;
      else delete S.Q[u.id];
      tout();
      S.undo = u;
      toast("L’annulation n’a pas été enregistrée.", { label: "Réessayer", fn: annuler }, 10000);
    }
  }
  function cocher(id) {
    const n = S.Q[id];
    if (!n) return;
    const x = parId(id);
    if (!fait(x) && verrou(x)) {
      toast("Termine d’abord les prérequis.");
      return;
    }
    /* Deux appuis trop rapprochés ne rouvrent pas ce qu'on vient d'acquérir */
    if (fait(x)) {
      if (S.frais?.id === id && performance.now() - S.frais.t < 1500) {
        refuser();
        return;
      }
    } else S.frais = { id, t: performance.now() };
    son(fait(x) ? "ferme" : x.k === "b" ? "boss" : "acquis");
    if (!fait(x)) {
      S.flash = id;
      setTimeout(() => charge(id), 60);
      gain(`+${fmt(xpDe(x))} XP`, id);
    }
    ecrire(
      id,
      Object.assign(
        {},
        n,
        { fait: fait(x) ? null : new Date().toISOString() },
        x.k === "b" && !fait(x) ? { prop: false } : {},
      ),
      fait(x)
        ? "Quête rouverte."
        : `${x.k === "b" ? "Boss vaincu" : "Quête acquise"} · +${fmt(xpDe(x))} XP`,
    );
    /* Dernier bouclier brisé : le viseur saute sur le coup final */
    if (CL.on && !fait(x) && S.vue === "boss" && !arbreOuvert()) {
      const b = bossSel().b,
        f =
          x.k === "b"
            ? document.querySelector(".cs[aria-current]")
            : b && etat(b) === "dispo" && document.querySelector("#bs-d .acq");
      if (f) poser(f, true);
    }
  }
  /* « +20 XP » qui s'élève depuis l'endroit du geste */
  function gain(txt, id) {
    if (!G || RM()) return;
    let p = dernier;
    if (performance.now() - dernier.t > 1500) {
      const b = document.querySelector(`#noeuds .nd[data-noeud="${CSS.escape(id)}"]`);
      if (b) {
        const r = b.getBoundingClientRect();
        p = { x: r.left + r.width / 2, y: r.top };
      } else p = { x: innerWidth / 2, y: innerHeight / 2 };
    }
    const e = document.createElement("div");
    e.className = "gain";
    e.textContent = txt;
    e.setAttribute("aria-hidden", "true");
    e.style.left = p.x + "px";
    e.style.top = p.y + "px";
    document.body.appendChild(e);
    G.fromTo(
      e,
      { y: 0, opacity: 0, scale: 0.7 },
      { y: -70, opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" },
    );
    G.to(e, {
      opacity: 0,
      y: -100,
      duration: 0.35,
      delay: 0.65,
      ease: "power2.in",
      onComplete: () => e.remove(),
    });
  }
  /* Montée de niveau : un bandeau bref (1,4 s), annoncé aussi par le message d'état */
  function niveauUp(qui, l, sous) {
    setTimeout(() => son("niveau"), 180);
    if (!G || RM()) return;
    document.querySelectorAll(".niveau-up").forEach((e) => e.remove());
    const e = document.createElement("div");
    e.className = "niveau-up";
    e.setAttribute("aria-hidden", "true");
    e.innerHTML = `<div><small>${esc(qui)}</small><b>Niveau ${l}</b><span>${esc(sous)}</span></div>`;
    document.body.appendChild(e);
    const c = e.firstElementChild;
    G.timeline({ onComplete: () => e.remove() })
      .fromTo(
        c,
        { scaleX: 0.2, opacity: 0 },
        { scaleX: 1, opacity: 1, duration: 0.3, ease: "power3.out" },
      )
      .from(c.children, { y: 12, opacity: 0, duration: 0.25, stagger: 0.06 }, "<.1")
      .to(c, { opacity: 0, duration: 0.2, delay: 1.1 });
  }
  let toastT;
  function toast(msg, action, attente) {
    const t = $("toast");
    S.tAction = action || null;
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" id="t-action"><kbd>Z</kbd>${esc(action.label)}</button>` : ""}`;
    t.hidden = false;
    aide();
    t.classList.toggle("haut", !$("arbre").hidden);
    const duree = attente || (action ? 5000 : 3000);
    clearTimeout(toastT);
    toastT = setTimeout(cacherToast, duree);
    if (G && !RM())
      G.fromTo(t, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: "power3.out" });
  }
  function cacherToast() {
    const t = $("toast");
    clearTimeout(toastT);
    if (t.hidden) return;
    if (G && !RM())
      G.to(t, {
        y: 10,
        opacity: 0,
        duration: 0.15,
        ease: "power2.in",
        onComplete: () => {
          t.hidden = true;
        },
      });
    else t.hidden = true;
  }
  $("toast").addEventListener("pointerenter", () => clearTimeout(toastT));
  $("toast").addEventListener("pointerleave", () => {
    toastT = setTimeout(cacherToast, 1800);
  });
  $("toast").addEventListener("click", (e) => {
    if (e.target.closest("#t-action")) {
      const a = S.tAction;
      cacherToast();
      a?.fn?.();
      return;
    }
    cacherToast();
  });

  /* ---------- Formulaires ---------- */
  const FQ = () => $("form-quete");
  const val = (nm) => FQ().querySelector(`input[name="${nm}"]:checked`)?.value;
  const radio = (nm, v) => {
    const r = FQ().querySelector(`input[name="${nm}"][value="${v}"]`);
    if (r) r.checked = true;
  };
  const supprBtn = () =>
    `<button class="fant danger" type="button" id="f-suppr"><i class="ti ti-trash" aria-hidden="true"></i>Supprimer la quête</button>`;
  function ouvrirDlg(d) {
    CL.sous = CL.cle;
    lenis?.stop();
    d.showModal();
    dessus(true);
    if (CL.on) {
      CL.vu = null;
      CL.el = null;
      setTimeout(() => {
        if (!d.open) return;
        const P = portee();
        poser(depart(P, candidats(P)), true);
      }, 30);
    }
    setTimeout(aide, 40);
    const f = d.querySelector("form") || d.firstElementChild,
      r = f.getBoundingClientRect();
    if (performance.now() - dernier.t < 1500)
      f.style.transformOrigin = `${Math.max(0, Math.min(r.width, dernier.x - r.left))}px ${Math.max(0, Math.min(r.height, dernier.y - r.top))}px`;
    else f.style.transformOrigin = "50% 50%";
    if (G && !RM())
      G.fromTo(
        f,
        { opacity: 0, scale: 0.94 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.2,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
      );
  }
  function formQuete(id, dom, h) {
    const n = id ? parId(id) : null;
    S.edit = { id: id || null, pre: new Set(n?.pre || []) };
    $("dq-titre").textContent = n ? "Modifier" : h ? "Nouveau boss" : "Nouvelle quête";
    $("f-d").innerHTML = DOM.map((d) => `<option value="${d.id}">${esc(d.n)}</option>`).join("");
    $("f-t").value = n?.t || "";
    $("f-d").value = n?.d || dom || S.dom || DOM[0].id;
    radio("f-k", n?.k || (h ? "b" : "q"));
    radio("f-s", n?.s || "r");
    radio("f-h", n?.h || h || "ct");
    $("f-xp").value = n?.xp ?? "";
    $("f-quand").value = n?.quand || "";
    $("f-note").value = n?.note || "";
    $("f-prop").checked = !!n?.prop;
    $("f-pre-q").value = "";
    $("f-err").textContent = "";
    S.edit.cle = id || `new:${$("f-d").value}:${h || ""}`;
    S.edit.sauve = false;
    const br = lireBr(),
      restaure = br && br.cle === S.edit.cle;
    if (restaure) appliquerBr(br);
    bascule();
    listePre(true);
    S.edit.init = JSON.stringify(etatForm());
    if (restaure)
      $("dq-sur").insertAdjacentHTML(
        "beforeend",
        '<span class="brouillon">brouillon repris</span>',
      );
    $("f-suppr-zone").innerHTML = n ? supprBtn() : "";
    $("dlg-quete").classList.remove("pre-ouverte");
    ouvrirDlg($("dlg-quete"));
    if (!MOB()) $("f-t").focus();
  }
  /* Brouillon : fermer sans enregistrer garde la saisie, la rouvrir la reprend (Glide p15) */
  const BR = "boussole-brouillon";
  const lireBr = () => {
    try {
      return JSON.parse(memo.get(BR) || "null");
    } catch {
      return null;
    }
  };
  const etatForm = () => ({
    t: $("f-t").value,
    d: $("f-d").value,
    k: val("f-k"),
    s: val("f-s"),
    h: val("f-h"),
    xp: $("f-xp").value,
    quand: $("f-quand").value,
    note: $("f-note").value,
    prop: $("f-prop").checked,
    pre: [...S.edit.pre].sort(),
  });
  function appliquerBr(b) {
    $("f-t").value = b.t || "";
    if (domOf(b.d)) $("f-d").value = b.d;
    radio("f-k", b.k || "q");
    radio("f-s", b.s || "r");
    radio("f-h", b.h || "ct");
    $("f-xp").value = b.xp || "";
    $("f-quand").value = b.quand || "";
    $("f-note").value = b.note || "";
    $("f-prop").checked = !!b.prop;
    S.edit.pre = new Set((b.pre || []).filter((p) => S.Q[p]));
  }
  $("dlg-quete").addEventListener("close", () => {
    $("dlg-quete").classList.remove("pre-ouverte");
    if (S.edit?.sauve) {
      const br = lireBr();
      if (br && br.cle === S.edit.cle) memo.set(BR, "");
      return;
    }
    const e = etatForm();
    if (JSON.stringify(e) !== S.edit?.init && e.t.trim()) {
      memo.set(BR, JSON.stringify(Object.assign({ cle: S.edit.cle }, e)));
      toast("Brouillon gardé : rouvre le formulaire pour le reprendre.", {
        label: "Effacer",
        fn: () => {
          memo.set(BR, "");
          toast("Brouillon effacé.");
        },
      });
    }
  });
  function bascule() {
    const b = val("f-k") === "b",
      h = val("f-h") || "ct",
      sz = val("f-s") || "r",
      d = domOf($("f-d").value);
    $("l-s").hidden = b;
    $("l-h").hidden = !b;
    $("l-prop").hidden = !b;
    $("f-xp").placeholder = String(b ? HZ[h][2] : SZ[sz][1]);
    $("dq-sur").textContent =
      `${d?.n || ""} · ${b ? "boss " + HZ[h][0].toLowerCase() : "quête " + SZ[sz][0]}`;
    const im = $("f-emb"),
      src = `/coulisses/boussole/images/${d?.id || "core"}.webp`;
    if (!im.src.endsWith(src)) im.src = src;
  }
  function compte() {
    const n = S.edit.pre.size,
      noms = [...S.edit.pre].map((p) => S.Q[p]?.t).filter(Boolean);
    $("f-pre-n").textContent = n ? `${n} lié${n > 1 ? "s" : ""}` : "aucun";
    $("pre-resume").textContent = n
      ? noms[0] + (n > 1 ? ` et ${n - 1} autre${n > 2 ? "s" : ""}` : "")
      : "aucun";
  }
  function listePre(ouverture) {
    const id = S.edit.id,
      interdit = id ? desc(id) : new Set();
    if (id) interdit.add(id);
    const plat = (t) =>
        String(t || "")
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
      q = plat($("f-pre-q").value.trim()),
      dom = $("f-d").value;
    const coche = (n) => (ouverture && S.edit.pre.has(n.id) ? 1 : 0);
    const ns = tous()
      .filter((n) => !interdit.has(n.id) && (!q || plat(n.t).includes(q)))
      .sort(
        (a, b) => coche(b) - coche(a) || (b.k === "b") - (a.k === "b") || a.t.localeCompare(b.t),
      );
    const ligne = (n) => {
      const e = etat(n);
      return `<label class="pq"><input type="checkbox" value="${esc(n.id)}"${S.edit.pre.has(n.id) ? " checked" : ""}><span class="mini ${n.k === "b" ? "boss " : ""}${e}" aria-hidden="true"><i class="ti ti-${icone(n)}"></i></span><span class="t">${esc(n.t)}<small>${esc(domOf(n.d)?.n || "")} · ${n.k === "b" ? HZ[n.h || "ct"][0].toLowerCase() : SZ[n.s || "r"][0]} · ${libEtat(n).toLowerCase()}</small></span><span class="chk" aria-hidden="true"><i class="ti ti-check"></i></span></label>`;
    };
    const ici = ns.filter((n) => n.d === dom),
      ail = ns.filter((n) => n.d !== dom);
    $("f-pre").innerHTML = ns.length
      ? (ici.length ? `<h5>${esc(domOf(dom)?.n || "")}</h5>${ici.map(ligne).join("")}` : "") +
        (ail.length ? `<h5>Autres domaines</h5>${ail.map(ligne).join("")}` : "")
      : '<p style="padding:12px;color:var(--brume);font-size:14px">Aucune quête ne correspond.</p>';
    compte();
  }
  FQ().addEventListener("change", (e) => {
    if (["f-k", "f-s", "f-h"].includes(e.target.name)) bascule();
  });
  $("f-d").addEventListener("change", () => {
    bascule();
    listePre();
  });
  $("f-pre-q").addEventListener("input", listePre);
  $("f-pre").addEventListener("change", (e) => {
    const c = e.target;
    if (c.type !== "checkbox") return;
    c.checked ? S.edit.pre.add(c.value) : S.edit.pre.delete(c.value);
    compte();
  });
  $("f-annule").addEventListener("click", () => $("dlg-quete").close());
  $("f-x").addEventListener("click", () => $("dlg-quete").close());
  $("pre-ouvrir").addEventListener("click", () => {
    $("dlg-quete").classList.add("pre-ouverte");
    setTimeout(() => $("f-pre-q").focus(), 30);
  });
  $("pre-ok").addEventListener("click", () => {
    $("dlg-quete").classList.remove("pre-ouverte");
    $("pre-ouvrir").focus();
  });
  $("dlg-quete").addEventListener("cancel", (e) => {
    if ($("dlg-quete").classList.contains("pre-ouverte")) {
      e.preventDefault();
      $("pre-ok").click();
    }
  });
  FQ().addEventListener("submit", async (e) => {
    e.preventDefault();
    const t = $("f-t").value.trim();
    if (!t) {
      $("f-err").textContent = "Donne un titre à la quête.";
      $("f-t").focus();
      return;
    }
    const k = val("f-k") || "q",
      id =
        S.edit.id ||
        (k === "b" ? "b-" : "q-") +
          Date.now().toString(36) +
          Math.random().toString(36).slice(2, 6);
    const ancien = S.Q[id] || {};
    const data = Object.assign({}, ancien, {
      t: t.slice(0, 140),
      d: $("f-d").value,
      k,
      pre: [...S.edit.pre].filter((p) => S.Q[p] && p !== id),
      quand: $("f-quand").value || "",
      note: $("f-note").value.trim().slice(0, 600),
      cree: ancien.cree || new Date().toISOString(),
    });
    const xp = $("f-xp").value;
    data.xp = xp === "" ? null : Math.max(0, Math.min(10000, Math.round(+xp)));
    if (k === "b") {
      data.h = val("f-h") || "ct";
      data.prop = $("f-prop").checked;
      delete data.s;
    } else {
      data.s = val("f-s") || "r";
      delete data.h;
      data.prop = false;
    }
    if (!("fait" in data)) data.fait = null;
    S.edit.sauve = true;
    $("dlg-quete").close();
    if (!$("arbre").hidden) S.sel = id;
    ecrire(
      id,
      data,
      S.edit.id ? "Modifications enregistrées." : k === "b" ? "Boss ajouté." : "Quête ajoutée.",
    );
  });
  $("dlg-quete").addEventListener("click", async (e) => {
    if (e.target.closest("#f-suppr")) {
      const id = S.edit.id;
      S.edit.sauve = true;
      $("dlg-quete").close();
      if (S.sel === id) S.sel = null;
      ecrire(id, null, "Quête supprimée.");
    }
  });
  const PCH = [
    ["p-nom", "nom"],
    ["p-naissance", "naissance"],
    ["p-heure", "heure"],
    ["p-lieu", "lieu"],
    ["p-soleil", "soleil"],
    ["p-asc", "ascendant"],
    ["p-chemin", "chemin"],
    ["p-lune", "lune"],
    ["p-mercure", "mercure"],
    ["p-venus", "venus"],
    ["p-mars", "mars"],
    ["p-note", "note"],
  ];
  const formProfil = () => {
    PCH.forEach(([i, k]) => {
      $(i).value = S.core?.[k] || "";
    });
    $("p-err").textContent = "";
    ouvrirDlg($("dlg-profil"));
  };
  $("p-x").addEventListener("click", () => $("dlg-profil").close());
  $("p-annule").addEventListener("click", () => $("dlg-profil").close());
  $("form-profil").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(PCH.map(([i, k]) => [k, $(i).value.trim().slice(0, 600)]));
    const avant = S.core;
    S.core = data;
    $("dlg-profil").close();
    if (S.vue === "core") core();
    toast("Profil enregistré.");
    try {
      await store.doc("profil/core").set(data);
    } catch {
      S.core = avant;
      if (S.vue === "core") core();
      toast("Le profil n’a pas pu être enregistré. Vérifie ta connexion et réessaie.");
    }
  });
  document.querySelectorAll("dialog").forEach((d) => {
    d.setAttribute("data-lenis-prevent", "");
    d.addEventListener("close", () => {
      if ($("arbre").hidden) lenis?.start();
    });
  });

  /* ---------- Rendu, navigation, événements ---------- */
  function tout() {
    rang();
    PAGES.forEach((v) => {
      $("vue-" + v).hidden = S.vue !== v;
    });
    if (S.vue === "carte") carte();
    else if (S.vue === "boss") boss();
    else if (S.vue === "core") core();
    else journal();
    if (S.vue !== "boss") gar?.marche(false);
    if (!$("arbre").hidden && S.dom) arbre(false);
    habillage();
    sauve();
    aide();
  }
  /* Braises derrière les écrans de menu (la carte a déjà sa scène) */
  let fxA = null;
  function ambiance() {
    const on = (S.vue !== "carte" || VL.i > 0) && !MOB() && $("arbre").hidden && FX.gl;
    $("ambiance").style.display = on ? "" : "none";
    if (on) {
      if (!fxA) fxA = FX.braises($("ambiance"));
      fxA?.start();
    } else fxA?.stop();
    fluxGo();
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) fluxGo();
  });
  const enHaut = () =>
    lenis
      ? lenis.scrollTo(0, { immediate: true, force: true })
      : scrollTo({ top: 0, behavior: "instant" });
  function montrerPage(vue) {
    S.vue = vue;
    S.retour = vue === "carte" ? VOLETS[VL.i] : vue;
    $("parch").classList.remove("ouverte");
    document.querySelector(".menu").classList.remove("cache");
    tout();
    voletPeindre();
    mer();
    enHaut();
    ambiance();
    window.ScrollTrigger?.refresh?.();
  }
  function entree(vue) {
    if (vue === "boss") {
      apparait("#bs-vie > *", { y: -14 }, 0.05);
      apparait("#bs-g", { x: -40 }, 0, 0.05, 0.4);
      apparait("#bs-d", { x: 40 }, 0, 0.05, 0.4);
      apparait("#rost .cs", { y: 14 }, 0.008, 0.1);
      viser(false);
    } else if (vue === "journal") {
      apparait(".jr-haut > *", { y: -12 }, 0.04);
      apparait("#chap", { x: -30 }, 0, 0.04, 0.35);
      apparait("#liste-journal .jq, #liste-journal .jch", { x: -18 }, 0.018, 0.06);
      if (!MOB()) apparait("#parch", { x: 50, rotation: 1.4 }, 0, 0.08, 0.45);
    } else if (vue === "core") {
      apparait("#pc-g > *", { x: -26 }, 0.04);
      apparait("#roue .papier, #roue .soleil", { scale: 0.9 }, 0.05, 0.02, 0.5);
      apparait("#roue .ax > *", { scale: 0.5 }, 0.012, 0.1, 0.35);
      apparait("#pc-d", { x: 40 }, 0, 0.06, 0.4);
      apparait("#pc-d .xe", { x: 16 }, 0.02, 0.14);
    } else if (VL.i) {
      apparait("#hudc", { y: -40 }, 0, 0.04, 0.4);
      voletEntre(VL.i);
    } else apparait(".titre > *", { y: 22 }, 0.05);
  }
  /* Rideau : la vague traverse l'écran, écume, lame, nuit. Il part dans le sens du menu et la page change quand l'écran est couvert. */
  let ride = null,
    rideauDim = "";
  function peindreRideau() {
    const W = Math.round(innerWidth * 1.36),
      H = Math.round(innerHeight * 1.08),
      k = W + "x" + H;
    if (k === rideauDim) return;
    rideauDim = k;
    /* Trois lames, bords en marches à 45°. Les traces dépassent du front comme une écume, des deux côtés : la vague peut venir de droite ou de gauche. */
    const O = ONDE,
      C = O.C,
      fin = (v) => v.toFixed(0),
      d = (p) => "M" + p.map((q) => fin(q[0]) + " " + fin(q[1])).join("L");
    const lame = (fond, tr, g, n, dedans) => {
      const r = O.alea(g),
        am = Math.min(120, W * 0.06),
        marge = am * 1.5,
        c1 = O.crete(H, marge, am, H * 0.22, g).map(([y, x]) => [x, y]),
        c2 = O.crete(H, marge, am, H * 0.22, g + 5).map(([y, x]) => [W - x, y]);
      let h = `<path d="${d([...c1, ...c2.slice().reverse()])}Z" fill="${fond}"/>`,
        fils = "",
        noe = "";
      [
        [c1, 1],
        [c2, -1],
      ].forEach(([c, s]) => {
        for (let i = 0; i < n; i++) {
          const p = O.decale(s > 0 ? c : c.slice().reverse(), -(12 + i * 13)),
            L = O.longueur(p);
          let a = r() * 90;
          while (a < L) {
            const e = Math.min(L, a + 160 + r() * 340),
              q = O.coupe(p, a, e);
            fils += d(q);
            noe += [q[0], q[q.length - 1]]
              .map((z) => `<circle cx="${fin(z[0])}" cy="${fin(z[1])}" r="4.2"/>`)
              .join("");
            a = e + 40 + r() * 120;
          }
        }
        for (let y = 30; y < H; y += 26 + r() * 34) {
          const x = O.point(c, (O.longueur(c) * y) / H),
            l = 24 + r() * 54,
            t = 8 + r() * 14,
            z = [
              [x[0] + s * 6, x[1]],
              [x[0] - s * l, x[1]],
              [x[0] - s * (l + t), x[1] + t],
            ];
          fils += d(z);
          noe += `<circle cx="${fin(z[2][0])}" cy="${fin(z[2][1])}" r="4.6"/>`;
        }
      });
      if (dedans)
        for (let k = 0; k < 9; k++) {
          const y = H * (0.1 + k * 0.1),
            b = (k % 2 ? 1 : -1) * (20 + r() * 40),
            x1 = W * (0.24 + r() * 0.1),
            x2 = W * (0.62 + r() * 0.1);
          const p = [
            [W * 0.15, y],
            [x1, y],
            [x1 + Math.abs(b), y + b],
            [x2, y + b],
            [x2 + Math.abs(b), y],
            [W * 0.85, y],
          ];
          h += `<path d="${d(p)}" fill="none" stroke="${k % 4 === 2 ? C.ocre : "#2a4468"}" stroke-width="3" stroke-linejoin="round"/><circle cx="${fin(p[0][0])}" cy="${fin(y)}" r="6" fill="${fond}" stroke="${k % 4 === 2 ? C.ocre : "#2a4468"}" stroke-width="3"/><circle cx="${fin(W * 0.85)}" cy="${fin(y)}" r="6" fill="${fond}" stroke="${k % 4 === 2 ? C.ocre : "#2a4468"}" stroke-width="3"/>`;
        }
      return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${h}<path d="${fils}" fill="none" stroke="${tr}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><g fill="${fond}" stroke="${tr}" stroke-width="2.4">${noe}</g></svg>`;
    };
    $("rideau").innerHTML =
      lame(C.ecume, C.creme, 3, 3) +
      lame(C.lame, C.creme, 19, 4) +
      lame(C.nuit, C.or, 37, 2, true) +
      '<div class="nom"><div><i></i><b></b></div></div>';
  }
  /* Nouvelle page : le curseur s'y pose là où tu l'avais laissé */
  function arrive(vue) {
    if (arbreOuvert() || dlgOuvert()) return;
    if (!CL.on) {
      $("vue-" + vue).focus({ preventScroll: true });
      aide();
      return;
    }
    if (document.activeElement?.id === "cherche") return;
    CL.vu = null;
    CL.el = null;
    document.activeElement?.blur?.();
    const P = portee(),
      L = candidats(P),
      m = parCle(CL.mem[memDe(P)]);
    poser(m && L.includes(m) ? m : depart(P, L), true);
  }
  function rideau(cible) {
    onglet(cible);
    son("page");
    const R = $("rideau");
    if (ride && !ride.couvert) {
      ride.cible = cible;
      R.querySelector("b").textContent = NOMS[cible];
      return;
    }
    ride?.tl.kill();
    peindreRideau();
    const sens = PAGES.indexOf(cible) >= PAGES.indexOf(S.vue) ? 1 : -1,
      W = innerWidth * 1.24,
      F = [...R.querySelectorAll("svg")],
      nom = R.querySelector(".nom"),
      moi = (ride = { cible, couvert: false });
    R.querySelector("b").textContent = NOMS[cible];
    R.classList.add("on");
    G.set(nom, { x: sens * W, opacity: 1 });
    const tl = (moi.tl = G.timeline({ defaults: { duration: 0.36, ease: "power2.inOut" } }));
    tl.fromTo(F, { x: sens * W }, { x: 0, stagger: 0.05 }, 0)
      .to(nom, { x: 0, duration: 0.4, ease: "power3.out" }, 0.1)
      .add(() => {
        moi.couvert = true;
        tl.pause();
        montrerPage(moi.cible);
        requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
      })
      .to(nom, { x: -sens * W, duration: 0.34, ease: "power2.in" }, ">.04")
      .to([...F].reverse(), { x: -sens * W, stagger: 0.05 }, "<.02")
      .add(() => entree(moi.cible), "<.16")
      .add(() => {
        R.classList.remove("on");
        if (ride === moi) ride = null;
        arrive(moi.cible);
      });
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)),
      premier = !S.vu;
    S.vu = true;
    if (h.startsWith("d-") && domOf(h.slice(2))) {
      if (premier) {
        onglet(S.vue, true);
        montrerPage(S.vue);
      }
      if ($("arbre").hidden) ouvrirArbre(h.slice(2));
      else if (S.dom !== h.slice(2)) changerDom(h.slice(2));
      return;
    }
    const iv = VOLETS.indexOf(h),
      cible = PAGES.includes(h) ? h : "carte";
    /* Les trois volets ont chacun leur adresse : on s'y rend tout de suite si la carte est déjà là, sinon on la prépare avant le lever de rideau */
    if (cible === "carte") {
      const la = S.vue === "carte" && !premier && !ride,
        i = iv < 0 ? 0 : iv;
      if (la) {
        if (i !== VL.i) volet(i);
      } else volet(i, 0);
    }
    if (premier) {
      onglet(cible, true);
      montrerPage(cible);
      return;
    }
    if (!$("arbre").hidden && !ferme) {
      if (cible !== S.vue) {
        onglet(cible);
        montrerPage(cible);
      }
      fermerArbre();
      return;
    }
    if (cible === (ride && !ride.couvert ? ride.cible : S.vue)) return;
    if (!G || RM()) {
      onglet(cible);
      montrerPage(cible);
      arrive(cible);
    } else rideau(cible);
  }
  document.addEventListener("click", (e) => {
    const parch = $("parch");
    if (MOB() && parch.classList.contains("ouverte") && !e.target.closest("#parch,dialog,.toast")) {
      parch.classList.remove("ouverte");
      return;
    }
    const t = e.target.closest(
      "[data-volet],[data-carte],[data-aller],[data-bs],[data-hz],[data-chap],[data-jq],[data-raz],[data-suivre],[data-suivante],[data-ferme-parch],[data-dom],[data-ouvre],[data-coche],[data-affronte],[data-edite],[data-nouveau],[data-sel],[data-valide],[data-va],[data-filtre],[data-onglet],[data-noeud],[data-ferme-fiche],#fermer,#prec,#suiv,#go-dispo,#z-plus,#z-moins,#z-centre,#z-fond,#ajout-q,#nouvelle,#edit-profil,#son",
    );
    if (!t) return;
    const d = t.dataset;
    if ("volet" in d) {
      volet(+d.volet);
      return;
    }
    if ("carte" in d && +d.carte !== PAQ.i) {
      tourner(+d.carte);
      return;
    }
    if ("carte" in d && !d.dom) return;
    if (t.id === "son") {
      basculeSon();
      return;
    }
    if (t.id === "edit-profil") {
      formProfil();
      return;
    }
    if (t.id === "fermer") {
      fermerArbre();
      return;
    }
    if (t.id === "prec" || t.id === "suiv") {
      const i = DOM.findIndex((x) => x.id === S.dom);
      changerDom(DOM[(i + (t.id === "suiv" ? 1 : DOM.length - 1)) % DOM.length].id);
      return;
    }
    if (t.id === "z-plus") {
      zoomer(1.25);
      return;
    }
    if (t.id === "z-moins") {
      zoomer(0.8);
      return;
    }
    if (t.id === "z-centre") {
      cadrer(true, true);
      return;
    }
    if (t.id === "z-fond") {
      const on = $("arbre").classList.contains("sans-fond");
      basculeFond(on);
      memo.set("boussole-fond", on ? "1" : "0");
      return;
    }
    if (t.id === "ajout-q") {
      formQuete(null, S.dom);
      return;
    }
    if (t.id === "nouvelle") {
      formQuete(null, S.fdom || "");
      return;
    }
    if (t.id === "go-dispo") {
      S.filtre = "dispo";
      S.fdom = "";
      location.hash = "journal";
      return;
    }
    if ("aller" in d) {
      if (d.bs) {
        const [a, b] = d.bs.split("|");
        S.bs = { d: a, h: b, i: 0 };
      }
      location.hash = d.aller;
      return;
    }
    if ("bs" in d) {
      const [a, b, i] = d.bs.split("|");
      choisirBoss(a, b, +i);
      return;
    }
    if ("hz" in d) {
      choisirBoss(bossSel().d, d.hz);
      return;
    }
    if ("chap" in d) {
      S.fdom = d.chap;
      S.jsel = null;
      son("choix");
      journal();
      $("liste-journal").scrollTop = 0;
      apparait("#liste-journal .jq, #liste-journal .jch", { x: -14 }, 0.014, 0, 0.24);
      return;
    }
    if ("raz" in d) {
      S.filtre = "tout";
      S.fdom = "";
      S.q = "";
      $("cherche").value = "";
      journal();
      return;
    }
    if ("jq" in d) {
      choisirQuete(d.jq);
      return;
    }
    if ("suivre" in d) {
      suivre(d.suivre);
      return;
    }
    if ("suivante" in d) {
      const vu = new Set(),
        go = (n) => {
          if (!n || vu.has(n.id)) return null;
          vu.add(n.id);
          if (etat(n) === "dispo") return n;
          for (const p of pres(n).filter((p) => !fait(p))) {
            const r = go(p);
            if (r) return r;
          }
          return null;
        },
        r = go(parId(d.suivante));
      if (r) choisirQuete(r.id);
      return;
    }
    if ("fermeParch" in d) {
      parch.classList.remove("ouverte");
      return;
    }
    if ("fermeFiche" in d) {
      selectionner(null);
      return;
    }
    if ("onglet" in d) {
      changerDom(d.onglet);
      return;
    }
    if ("noeud" in d) {
      const id = d.noeud;
      if (d.type === "e") {
        const n = parId(id);
        if (n) changerDom(n.d, id);
        return;
      }
      son("choix");
      selectionner(S.sel === id && MOB() ? null : id);
      return;
    }
    if ("coche" in d) {
      JEU.tenter(d.coche);
      return;
    }
    if ("affronte" in d) {
      JEU.combat(d.affronte);
      return;
    }
    if ("edite" in d) {
      formQuete(d.edite);
      return;
    }
    if ("valide" in d) {
      const n = S.Q[d.valide];
      if (n) {
        son("acquis");
        ecrire(d.valide, Object.assign({}, n, { prop: false }), "Boss validé.");
      }
      return;
    }
    if ("nouveau" in d) {
      formQuete(null, d.nouveau || "", d.h || null);
      return;
    }
    if ("va" in d) {
      changerDom(d.va, d.sel2);
      return;
    }
    if ("sel" in d) {
      if (d.dom && d.dom !== S.dom) changerDom(d.dom, d.sel);
      else selectionner(d.sel);
      return;
    }
    if ("filtre" in d) {
      S.filtre = d.filtre;
      S.jsel = null;
      son("choix");
      journal();
      $("liste-journal").scrollTop = 0;
      apparait("#liste-journal .jq, #liste-journal .jch", { x: -14 }, 0.014, 0, 0.24);
      return;
    }
    const r = t.getBoundingClientRect(),
      o = { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 160) };
    if ("ouvre" in d) {
      S.retour = ici();
      history.pushState(null, "", "#d-" + d.dom);
      ouvrirArbre(d.dom, d.ouvre, o);
      return;
    }
    if ("dom" in d) {
      S.retour = ici();
      history.pushState(null, "", "#d-" + d.dom);
      ouvrirArbre(d.dom, null, o);
    }
  });
  const ici = () => (S.vue === "carte" ? VOLETS[VL.i] : S.vue);
  const versArbre = (id, el) => {
    const n = parId(id);
    if (!n) return;
    const r = el?.getBoundingClientRect();
    S.retour = ici();
    history.pushState(null, "", "#d-" + n.d);
    ouvrirArbre(n.d, id, r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null);
  };
  /* ---------- Clavier : un seul curseur pour tout le jeu ----------
   Les flèches vont à l'élément le plus proche dans la direction voulue, zone par zone. Le vrai focus suit, donc Entrée,
   Espace et les lecteurs d'écran marchent sans code en plus. Une boucle recale le viseur sur l'élément à chaque image :
   il reste collé pendant un défilement, un glissement d'arbre ou un nouveau rendu. */
  const CL = {
    on: false,
    el: null,
    cle: "",
    mem: {},
    avant: "",
    sous: "",
    anc: null,
    r: null,
    vu: null,
    o: { x: 0, y: 0, w: 0, h: 0, p: 0 },
    raf: 0,
    t: 0,
    pas: 0,
    souris: null,
  };
  const ZONES = {
    carte: ["#hudc", ".titre", "#scene", "#domaines", "#v-faire", "#v-boss", "#rail"],
    boss: ["#bs-hz", "#bs-g", "#bs-d", "#rost"],
    journal: ["#filtre", ".jr-outils", "#chap", "#liste-journal", "#parch"],
    core: ["#pc-g", "#roue", "#pc-d"],
    arbre: [".ac-haut", "#noeuds", "#fiche", ".ac-coin", ".ac-zoom"],
    parch: ["#parch"],
    forme: [".col-g", ".col-d", ".f-actes", ".hud-tete", ".hud-corps"],
  };
  /* En entrant dans une zone, on retombe sur son choix en cours ou son action principale, jamais sur un voisin au hasard */
  const COURANT = {
    "#domaines": ".dc.on",
    "#rail": "#rail [aria-current=true]",
    "#filtre": "#filtre [aria-pressed=true]",
    "#chap": "#chap [aria-pressed=true]",
    "#liste-journal": ".jq[aria-current]",
    "#rost": ".cs[aria-current]",
    "#bs-hz": "#bs-hz [aria-pressed=true]",
    "#noeuds": ".nd.sel",
    ".ac-haut": "#ac-onglets [aria-current=true]",
    "#parch": ".pied-p .btn",
    "#fiche": "#fiche .pied .acquerir|#fiche .corps button|#fiche .pied button",
  };
  const courant = (z, L) => {
    for (const q of (COURANT[z] || "").split("|")) {
      const e = q && L.find((x) => x.matches(q));
      if (e) return e;
    }
    return null;
  };
  const CHOISI = ".cs[aria-current],.jq[aria-current],.nd.sel";
  const dlgOuvert = () => document.querySelector("dialog[open]");
  const arbreOuvert = () => !$("arbre").hidden && !ferme;
  function portee() {
    const d = dlgOuvert();
    if (d)
      return {
        nom: "forme",
        r: [d],
        z: d.id === "arene" ? [".ar-l", ".ar-q", ".ar-f", ".ar-x"] : ZONES.forme,
      };
    if (arbreOuvert()) return { nom: "arbre", r: [$("arbre")], z: ZONES.arbre };
    if (MOB() && $("parch").classList.contains("ouverte"))
      return { nom: "parch", r: [$("parch")], z: ZONES.parch };
    return {
      nom: S.vue,
      r: [$("vue-" + S.vue), document.querySelector(".menu")],
      z: [...ZONES[S.vue], ".menu"],
      page: true,
    };
  }
  /* Ce que le viseur encadre : la carte, la ligne ou la bulle entière plutôt que le seul bouton */
  const cadre = (e) =>
    e.matches("input[type=radio],input[type=checkbox]")
      ? e.closest("label")
      : e.matches(".b-faire .t,.ph .t")
        ? e.closest("li")
        : e.closest(".quete-q,.menu-d") || e;
  /* La carte jouable est toujours au centre : le viseur y reste et ce sont les cartes qui passent */
  const rectCarte = (e) => {
    const b = $("domaines").getBoundingClientRect(),
      w = e.offsetWidth,
      h = e.offsetHeight;
    return new DOMRect(b.left + (b.width - w) / 2, b.top + (b.height - h) / 2, w, h);
  };
  const rectDe = (e) =>
    (e.classList.contains("dc") ? rectCarte(e) : null) ||
    (e.classList.contains("et") && orr?.ou?.(e.dataset.dom || "__coeur")) ||
    cadre(e).getBoundingClientRect();
  const montrable = (e) =>
    !e.disabled &&
    !e.matches(".marque,.dc:not(.on),#puces button") &&
    !e.closest("[inert]") &&
    (e.type !== "radio" ||
      e.checked ||
      !e.form?.querySelector(`input[name="${e.name}"]:checked`)) &&
    (e.checkVisibility
      ? e.checkVisibility({ visibilityProperty: true })
      : e.getClientRects().length > 0);
  const candidats = (P) =>
    P.r
      .flatMap((r) => [...r.querySelectorAll("a[href],button,input,select,textarea")])
      .filter(montrable);
  const zoneDe = (e, P) => P.z.find((z) => e.closest(z)) || "";
  const cleDe = (e, P) => {
    if (e.id) return "#" + CSS.escape(e.id);
    const a = [...e.attributes]
      .filter((x) => (x.name.startsWith("data-") && x.name !== "data-y") || x.name === "href")
      .map((x) => `[${x.name}="${x.value.replace(/["\\]/g, "\\$&")}"]`)
      .join("");
    return `${zoneDe(e, P)} ${e.tagName.toLowerCase()}${a}`.trim();
  };
  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const parCle = (k) => {
    if (!k) return null;
    let l = [];
    try {
      l = [...document.querySelectorAll(k)].filter(montrable);
    } catch {}
    return l.length > 1 && CL.r ? l.sort((a, b) => loin(a) - loin(b))[0] : l[0] || null;
  };
  const loin = (e) => {
    const a = centre(rectDe(e)),
      b = centre(CL.r);
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  /* Le meilleur voisin : d'abord l'axe demandé, puis l'alignement. L'ancre garde la colonne quand on descend plusieurs fois. */
  function cherche(dx, dy, c, L, P, serre) {
    const A = rectDe(c),
      ca = centre(A),
      hz = !!dx,
      k = cadre(c),
      noeud = c.matches(".nd,.ax,.et");
    let best = null,
      bs = 1e9;
    for (const e of L) {
      const B = rectDe(e),
        cb = centre(B);
      if (!B.width || (cb.x - ca.x) * dx + (cb.y - ca.y) * dy < 4) continue;
      const prim = hz
          ? dx > 0
            ? B.left - A.right
            : A.left - B.right
          : dy > 0
            ? B.top - A.bottom
            : A.top - B.bottom,
        imb = k.contains(e) || cadre(e).contains(c);
      if (!imb && prim < -0.6 * Math.min(hz ? A.width : A.height, hz ? B.width : B.height))
        continue;
      const p = hz ? (CL.anc?.y ?? ca.y) : (CL.anc?.x ?? ca.x),
        lo = hz ? B.top : B.left,
        hi = hz ? B.bottom : B.right,
        ec = p < lo ? lo - p : p > hi ? p - hi : 0;
      const chev = Math.min(hi, hz ? A.bottom : A.right) - Math.max(lo, hz ? A.top : A.left) > 0,
        av = Math.max(0, prim);
      if (serre && !chev && ec > (noeud ? av * 2 + 60 : hz ? av * 1.2 + 30 : av * 3 + 260))
        continue;
      const s =
        av +
        ec * (chev ? 0.5 : 2.2) +
        Math.abs(hz ? cb.y - ca.y : cb.x - ca.x) * 0.08 +
        (chev ? 0 : 40);
      if (s < bs) {
        bs = s;
        best = e;
      }
    }
    return best;
  }
  function depart(P, L) {
    const vue = (e) => {
        const r = rectDe(e);
        return r.width && r.bottom > 70 && r.top < innerHeight - 50;
      },
      ici = (q) => L.find((x) => x.matches(q)) || null,
      a = document.activeElement;
    if (P.nom === "forme")
      return L.includes(a)
        ? a
        : ici(".sk.ok,.rep") || ici(".ar-f .btn") || ici("input:not([type=radio])") || L[0];
    if (L.includes(a) && vue(a) && a.id !== "fermer") return a;
    if (P.nom === "arbre") return ici(".nd.sel") || ici(".nd.dispo") || ici(".nd") || L[0];
    if (P.nom === "parch") return ici(".pied-p .btn") || L[0];
    if (CL.el && L.includes(CL.el) && vue(CL.el)) return CL.el;
    if (P.nom === "boss") return ici(".cs[aria-current]");
    if (P.nom === "journal")
      return ici(".jq[aria-current]") || ici(".jq") || ici("#chap [aria-pressed=true]");
    if (P.nom === "core") return ici(".ax.vif") || ici(".ax") || L[0];
    if (P.nom === "carte")
      return VL.i === 1
        ? ici(".dc.on")
        : VL.i === 2
          ? ici("#v-faire .t") || ici(".bm")
          : ici("#suivie button") || ici("#go-dispo");
    return (
      L.filter((e) => !e.closest(".menu") && vue(e)).sort(
        (x, y) => rectDe(x).top - rectDe(y).top || rectDe(x).left - rectDe(y).left,
      )[0] || ici("#go-dispo")
    );
  }
  const memDe = (P) => (P.nom === "carte" ? "carte" + VL.i : P.nom);
  function versVolet(i) {
    allumer();
    volet(i);
    CL.el = null;
    document.activeElement?.blur?.();
    const P = portee(),
      L = candidats(P),
      m = parCle(CL.mem[memDe(P)]);
    poser(m && L.includes(m) ? m : depart(P, L), true);
  }
  function aller(dx, dy) {
    const P = portee(),
      L = candidats(P);
    let c = CL.on && L.includes(CL.el) ? CL.el : null;
    if (!c) {
      const d = depart(P, L);
      if (!d) return;
      if (!d.matches(CHOISI)) {
        poser(d);
        return;
      }
      allumer();
      c = d;
    }
    const z = zoneDe(c, P);
    if (dx && c.matches(".dc")) {
      tourner(PAQ.i + dx);
      poser(document.querySelector(".dc.on"), true);
      return;
    }
    if (z === ".menu" && dy > 0) {
      const m = parCle(CL.mem[memDe(P)]),
        M = L.filter((e) => zoneDe(e, P) !== ".menu");
      CL.el = null;
      document.activeElement?.blur?.();
      poser((m && M.includes(m) && m) || depart(P, M));
      return;
    }
    const axe = dx ? "y" : "x";
    if (CL.anc?.[axe] == null) CL.anc = { [axe]: centre(rectDe(c))[axe] };
    let n = cherche(
      dx,
      dy,
      c,
      L.filter((e) => e !== c && zoneDe(e, P) === z),
      P,
      true,
    );
    if (!n) {
      /* Au bord d'un panneau : d'abord le panneau d'en face, sinon n'importe quel voisin */
      const H = L.filter((e) => {
          const y = zoneDe(e, P);
          return y !== z && y !== ".menu";
        }),
        A = rectDe(c),
        face = H.filter((e) => {
          const y = zoneDe(e, P),
            b = y && e.closest(y).getBoundingClientRect();
          return (
            b && (dx ? b.top < A.bottom && b.bottom > A.top : b.left < A.right && b.right > A.left)
          );
        });
      n = cherche(dx, dy, c, face, P, false) || cherche(dx, dy, c, H, P, false);
      const q = n && courant(zoneDe(n, P), L);
      if (q) {
        n = q;
        CL.anc = null;
      }
    }
    if (!n && z === "#rost" && dx) {
      const y = centre(rectDe(c)).y;
      n = L.filter((e) => e.matches(".cs") && Math.abs(centre(rectDe(e)).y - y) < 8).sort(
        (a, b) => (rectDe(a).left - rectDe(b).left) * dx,
      )[0];
      if (n === c) n = null;
    }
    if (!n && dy < 0 && P.page && z !== ".menu")
      n = document.querySelector(".vues a[aria-current]");
    /* Au bout d'un volet, on passe au suivant */
    if (!n && P.nom === "carte" && dx && z !== ".menu" && VL.i + dx >= 0 && VL.i + dx < 3) {
      versVolet(VL.i + dx);
      return;
    }
    if (!n) {
      buter(dx, dy);
      return;
    }
    poser(n);
  }
  /* Certains choix suivent le curseur, comme dans un menu de jeu : boss, quête, nœud, chapitre, filtre, domaine */
  function suit(e) {
    const d = e.dataset;
    if (e.matches("#rost .cs")) {
      if (!e.hasAttribute("aria-current")) {
        const [a, b, i] = d.bs.split("|");
        choisirBoss(a, b, +i);
        return true;
      }
    } else if (e.matches(".jq")) {
      if (d.jq !== S.jsel || !e.hasAttribute("aria-current")) {
        choisirQuete(d.jq, true);
        return true;
      }
    } else if (e.matches("#noeuds .nd")) {
      if (S.sel !== d.noeud) selectionner(d.noeud);
    } else if (e.matches("#rail button")) {
      if (e.getAttribute("aria-current") !== "true") {
        volet(+e.dataset.volet);
        return true;
      }
    } else if (e.matches("#chap button,#filtre button")) {
      if (e.getAttribute("aria-pressed") !== "true") {
        e.click();
        return true;
      }
    } else if (e.matches("#bs-hz button")) {
      if (e.getAttribute("aria-pressed") !== "true") {
        e.click();
        return true;
      }
    } else if (e.matches("#ac-onglets button")) {
      if (d.onglet !== S.dom) {
        changerDom(d.onglet);
        return true;
      }
    }
    return false;
  }
  function poser(e, muet) {
    if (!e) return;
    const P = portee();
    allumer();
    depuis(e);
    if (e.closest(".menu")) document.querySelector(".menu").classList.remove("cache");
    CL.el = e;
    CL.cle = cleDe(e, P);
    if (P.page && zoneDe(e, P) !== ".menu") {
      if (!e.closest("#rail")) CL.mem[memDe(P)] = CL.cle;
    }
    e.focus({ preventScroll: true });
    const joue = suit(e);
    if (!CL.el.isConnected) {
      const n = parCle(CL.cle);
      if (n) {
        CL.el = n;
        n.focus({ preventScroll: true });
      }
    }
    if (!joue && !muet) son("choix");
    amener(CL.el);
    aide();
  }
  /* Le viseur part de l'ancienne place et rejoint la nouvelle en ~0,2 s : seul l'écart est animé, jamais la cible */
  function depuis(e) {
    const b = rectDe(e),
      v = CL.vu;
    CL.r = b;
    CL.o =
      v && b.width
        ? { x: v.x - b.left, y: v.y - b.top, w: v.w - b.width, h: v.h - b.height, p: 7 }
        : { x: 0, y: 0, w: 0, h: 0, p: 16 };
  }
  function viseBoucle(t) {
    if (!CL.on) {
      CL.raf = 0;
      return;
    }
    CL.raf = requestAnimationFrame(viseBoucle);
    const v = $("cible"),
      dt = Math.min(60, t - CL.t || 16);
    CL.t = t;
    if (CL.el && (!CL.el.isConnected || !montrable(CL.el)) && !ride) {
      const n = parCle(CL.cle) || proche();
      if (n) poser(n, true);
      else CL.el = null;
    }
    const b = CL.el && rectDe(CL.el);
    if (!b || !b.width) {
      v.classList.remove("on");
      CL.vu = null;
      return;
    }
    const k = RM() ? 0 : Math.exp(-dt / 45),
      o = CL.o;
    for (const c in o) o[c] = Math.abs(o[c]) < 0.3 ? 0 : o[c] * k;
    CL.r = b;
    const m = (CL.el.matches(".vues a") ? -5 : CL.el.matches(".nd,.et,.ax") ? 7 : 5) + o.p,
      n = { x: b.left + o.x, y: b.top + o.y, w: b.width + o.w, h: b.height + o.h };
    CL.vu = n;
    const s = `translate(${(n.x - m).toFixed(1)}px,${(n.y - m).toFixed(1)}px)`,
      w = (n.w + m * 2).toFixed(1) + "px",
      h = (n.h + m * 2).toFixed(1) + "px";
    if (v.style.transform !== s) v.style.transform = s;
    if (v.style.width !== w) v.style.width = w;
    if (v.style.height !== h) v.style.height = h;
    v.classList.add("on");
  }
  /* L'élément visé a disparu (quête acquise, filtre changé) : on glisse vers son plus proche voisin */
  function proche() {
    const P = portee(),
      L = candidats(P);
    if (!CL.r || !L.length) return depart(P, L);
    const z = P.z.find((q) => CL.cle.startsWith(q)),
      M = z ? L.filter((e) => e.closest(z)) : [];
    return (
      (M.length ? M : L.filter((e) => !e.closest(".menu"))).sort((a, b) => loin(a) - loin(b))[0] ||
      depart(P, L)
    );
  }
  function allumer() {
    if (CL.on) return;
    CL.on = true;
    CL.vu = null;
    document.documentElement.classList.add("clavier");
    CL.t = performance.now();
    if (!CL.raf) CL.raf = requestAnimationFrame(viseBoucle);
  }
  function eteindre() {
    if (!CL.on) return;
    CL.on = false;
    CL.anc = null;
    document.documentElement.classList.remove("clavier");
    $("cible").classList.remove("on");
    aide();
  }
  function buter(dx, dy) {
    son("ferme");
    if (!RM())
      $("cible").animate?.(
        [{ translate: "0 0" }, { translate: `${dx * 8}px ${dy * 8}px` }, { translate: "0 0" }],
        { duration: 170, easing: "cubic-bezier(.3,.7,.3,1)" },
      );
  }
  function refuser() {
    if (!RM())
      $("cible").animate?.(
        [0, -6, 6, -4, 0].map((x) => ({ translate: x + "px 0" })),
        { duration: 220 },
      );
  }
  /* Amène l'élément dans la partie visible, dans son panneau puis dans la page */
  function amener(e) {
    if (e.closest("#noeuds,.menu")) return;
    const c = cadre(e),
      doux = RM() ? "auto" : "smooth";
    for (let p = c.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p),
        a = c.getBoundingClientRect(),
        b = p.getBoundingClientRect();
      if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 2) {
        const h = p.id === "liste-journal" ? 58 : 14,
          y =
            a.top < b.top + h
              ? a.top - b.top - h
              : a.bottom > b.bottom - 14
                ? a.bottom - b.bottom + 14
                : 0;
        if (y) p.scrollBy({ top: y, behavior: doux });
      }
      if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 2) {
        const x =
          a.left < b.left + 20
            ? a.left - b.left - 60
            : a.right > b.right - 20
              ? a.right - b.right + 60
              : 0;
        if (x) p.scrollBy({ left: x, behavior: doux });
      }
    }
    if (!portee().page || S.vue === "carte" || !MOB()) return;
    const r = rectDe(e),
      haut = 84,
      bas = innerHeight - (MOB() ? 116 : 56);
    let y = scrollY;
    if (r.height > bas - haut || r.top < haut) y += r.top - haut - 24;
    else if (r.bottom > bas) y += r.bottom - bas + 24;
    y = Math.max(0, y);
    if (Math.abs(y - scrollY) < 2) return;
    if (lenis) lenis.scrollTo(y, { duration: 0.55, force: true });
    else scrollTo({ top: y, behavior: doux });
  }
  /* La quête visée : celle de l'élément sous le curseur, sinon celle que l'écran montre */
  const PORTE =
    "[data-jq],[data-coche],[data-affronte],[data-ouvre],[data-edite],[data-suivre],[data-valide],[data-noeud],[data-sel],[data-q]";
  function quete() {
    const e = CL.on && CL.el?.isConnected ? CL.el : null,
      d = e?.closest(PORTE)?.dataset,
      id =
        d &&
        (d.jq ||
          d.coche ||
          d.affronte ||
          d.ouvre ||
          d.edite ||
          d.suivre ||
          d.valide ||
          d.noeud ||
          d.sel ||
          d.q);
    if (id) return parId(id);
    if (e && !e.closest("#rost,#fiche,#parch,#bs-d,.ac-haut,.menu,.ac-zoom,.ac-coin")) return null;
    return arbreOuvert()
      ? S.sel && parId(S.sel)
      : S.vue === "journal"
        ? S.jsel && parId(S.jsel)
        : S.vue === "boss"
          ? bossSel().b
          : null;
  }
  const visee = () => {
    const P = portee();
    return CL.on && CL.el?.isConnected
      ? CL.el
      : P.nom === "arbre"
        ? document.querySelector(".nd.sel")
        : P.nom === "boss"
          ? document.querySelector(".cs[aria-current]")
          : P.nom === "journal" && !MOB()
            ? document.querySelector(".jq[aria-current]")
            : null;
  };
  function verbe(e) {
    if (!e) return "";
    const d = e.dataset;
    if (e.matches(".jq")) return MOB() ? "Lire" : "Voir l’arbre";
    if (e.matches(".cs"))
      return e.classList.contains("vide")
        ? "Définir ce boss"
        : e.classList.contains("fait")
          ? "Voir l’arbre"
          : "Affronter";
    if (e.matches(".nd"))
      return d.type === "g"
        ? "Définir ce boss"
        : d.type === "e"
          ? "Aller au domaine"
          : "Voir la fiche";
    if (e.matches(".vues a")) return e.hasAttribute("aria-current") ? "" : "Ouvrir la page";
    if (e.matches("#chap button,#filtre button,#ac-onglets button,#bs-hz button,#rail button"))
      return "";
    if (d.aller || d.affronte) return "Affronter";
    if (d.coche) {
      const n = parId(d.coche);
      return !n ? "" : fait(n) ? "Rouvrir" : n.k === "b" ? "Affronter" : "Acquérir";
    }
    if (d.valide) return "Valider";
    if (d.suivre) return "Suivre";
    if (d.edite || e.id === "edit-profil" || d.champ) return "Modifier";
    if (d.nouveau != null) return "Écrire";
    if (d.exploit) return "Y travailler";
    if (d.ouvre || d.dom) return "Voir l’arbre";
    if (d.sel || d.jq || d.suivante) return "Aller à la quête";
    if (e.id === "cherche") return "Voir les résultats";
    if (e.matches("a")) return "Ouvrir";
    return "Choisir";
  }
  function nomDe(e) {
    if (!e) return "";
    const q = e.closest(PORTE + ",.cs,#bs-d,#fiche,#parch") && quete();
    if (q) return q.t;
    if (e.matches(".cs.vide")) {
      const [a, b] = e.dataset.bs.split("|");
      return `${domOf(a).n}, ${HZ[b][0].toLowerCase()}`;
    }
    if (e.dataset.dom) return domOf(e.dataset.dom)?.n || "";
    if (e.dataset.nom) return e.dataset.nom;
    if (e.matches("#chap button")) return e.querySelector("span").textContent;
    if (e.matches("#filtre button,.vues a,#rail button"))
      return [...e.childNodes].find((x) => x.nodeType === 3)?.textContent.trim() || "";
    if (e.id === "rang") return "Ton rang";
    return (
      e.getAttribute("aria-label")?.split(/[:.,]/)[0] ||
      (e.querySelector("b")?.textContent.length > 3
        ? e.querySelector("b").textContent
        : e.textContent.replace(/^\d(?=\D)/, "")) ||
      ""
    )
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
  }

  /* ---------- Barre d'aide : seulement ce qui marche ici, maintenant ---------- */
  const MAC = /Mac|iP(hone|ad)/.test(navigator.platform || "");
  if (MAC) $("k-cmd").textContent = "⌘";
  const FL = { t: "", k: ["↑", "↓", "←", "→"] };
  function aide() {
    const L = [],
      P = portee(),
      e = visee(),
      add = (t, k, l) => L.push({ t, k: [].concat(k), l });
    let ou = "";
    if (P.nom === "forme") {
      const a = document.activeElement;
      ou =
        a?.closest?.(".pq")?.querySelector(".t")?.firstChild?.textContent ||
        a?.closest?.(".hc")?.querySelector("span")?.textContent ||
        "";
      if (dlgOuvert().id === "arene") {
        ou = "";
        JEU.aide(add);
      } else if (dlgOuvert().id === "dlg-aide") add("Escape", "Échap", "Reprendre la partie");
      else if (dlgOuvert().id === "dlg-carnets") {
        add("", FL.k, "Se déplacer");
        add("", "Entrée", "Ouvrir");
        add("", "Échap", "Reprendre la partie");
      } else {
        add("", ["↑", "↓"], "Changer de champ");
        if (a?.type === "radio" || a?.matches?.("select")) add("", ["←", "→"], "Choisir");
        if (a?.type === "checkbox") add("", "Espace", "Cocher");
        if (a?.type === "date") add("", "Entrée", "Calendrier");
        add("", [MAC ? "⌘" : "Ctrl", "Entrée"], "Enregistrer");
        add("", "Échap", "Fermer");
      }
    } else {
      const n = quete(),
        v = verbe(e);
      ou = nomDe(e);
      add("", FL.k, "Se déplacer");
      if (v) add("Enter", "Entrée", v);
      if (n) {
        const s = etat(n);
        if (s !== "verrou" || n.k === "b")
          add("a", "A", s === "fait" ? "Rouvrir" : n.k === "b" ? "Affronter" : "Acquérir");
        if (n.prop && s !== "fait") add("v", "V", "Valider");
        if (s !== "fait") add("s", "S", S.suivi === n.id ? "Ne plus suivre" : "Suivre");
        add("m", "M", "Modifier");
      } else if (S.vue === "core" && P.page) add("m", "M", "Modifier le profil");
      if (!$("toast").hidden && S.tAction) add("z", "Z", S.tAction.label);
      if (P.nom === "arbre") {
        add("Escape", "Échap", "Retour");
        add("", ["Maj", "←", "→"], "Domaine");
        add("+", ["+", "−"], "Zoom");
        add("c", "C", "Cadrer");
      } else {
        if (e?.matches(".dc")) add("", ["←", "→"], "Domaine");
        if (S.vue === "carte") add("", ["Maj", "←", "→"], "Volet");
        add("n", "N", "Nouvelle quête");
        add("/", "/", "Chercher");
        add("", ["1", "2", "3", "4"], "Pages");
        if (S.vue !== "carte") add("Escape", "Échap", "Carte");
      }
    }
    const h =
      (ou ? `<span class="ou"><i></i><b>${esc(ou)}</b></span>` : "") +
      L.map(
        (x) =>
          `<span class="tc"${x.t ? ` data-t="${x.t}"` : ""}>${x.k.map((z) => `<kbd>${z}</kbd>`).join("")}${esc(x.l)}</span>`,
      ).join("");
    const z = $("cmd-l");
    if (z.dataset.h !== h) {
      z.dataset.h = h;
      z.innerHTML = h;
    }
  }
  /* La barre et le viseur passent au-dessus des fenêtres ouvertes */
  function dessus(on) {
    [$("cmd"), $("cible")].forEach((e) => {
      if (!e.showPopover) return;
      try {
        if (e.hasAttribute("popover")) {
          e.hidePopover();
          e.removeAttribute("popover");
        }
        if (on) {
          e.setAttribute("popover", "manual");
          e.showPopover();
        }
      } catch {}
    });
  }
  $("cmd").addEventListener("pointerdown", (e) => e.preventDefault());
  $("cmd").addEventListener("click", (e) => {
    const t = e.target.closest("[data-t]")?.dataset.t;
    if (!t) return;
    if (!touche(t, {})) visee()?.click();
  });
  const eveil = () => $("cmd").classList.toggle("dort", !document.hasFocus());
  addEventListener("blur", () => setTimeout(eveil, 60));
  addEventListener("focus", eveil);
  setTimeout(eveil, 400);
  function appuie(k) {
    const n =
      {
        ArrowUp: "↑",
        ArrowDown: "↓",
        ArrowLeft: "←",
        ArrowRight: "→",
        Enter: "Entrée",
        Escape: "Échap",
        Shift: "Maj",
        " ": "Espace",
        "-": "−",
        Meta: "⌘",
        Control: "Ctrl",
      }[k] || k.toUpperCase();
    $("cmd")
      .querySelectorAll("kbd")
      .forEach((b) => {
        if (b.textContent !== n) return;
        b.classList.remove("tape");
        void b.offsetWidth;
        b.classList.add("tape");
      });
  }
  const exploit = (i) => {
    const e = exploits()[i];
    if (!e) return;
    if (e.go === "boss") {
      const n = tous()
          .filter((x) => x.k === "b" && !fait(x))
          .sort(ordre),
        v = DOM.flatMap((d) => HOR.map((h) => ({ d: d.id, h, i: 0 }))).find(
          (c) => !bossDe(c.d, c.h).length,
        ),
        b =
          e.quoi === "prop"
            ? n.find((x) => x.prop)
            : e.quoi === "lt"
              ? n.find((x) => x.h === "lt")
              : null;
      S.bs = e.quoi === "vide" && v ? v : b ? { d: b.d, h: b.h || "ct", i: 0 } : null;
    } else if (e.go === "journal") {
      S.filtre = "dispo";
      S.fdom = "";
      S.jsel = null;
    }
    location.hash = e.go;
  };

  /* ---------- Les touches ---------- */
  /* Changer de page au clavier allume le viseur : tu vois tout de suite où tu es */
  function versPage(v) {
    allumer();
    if (v === "carte" && S.vue === "carte" && !ride && !arbreOuvert() && VL.i) {
      versVolet(0);
      return;
    }
    if (v !== (ride?.cible || S.vue) || arbreOuvert()) {
      location.hash = v;
      return;
    }
    const P = portee();
    if (!CL.el) poser(depart(P, candidats(P)));
  }
  function touche(k, { F, maj, rep }) {
    const arb = arbreOuvert(),
      e = visee();
    if (k === "?" || k === "h") {
      allumer();
      ouvrirDlg($("dlg-aide"));
      return true;
    }
    if (k === "z") {
      if (!$("toast").hidden && S.tAction) {
        const a = S.tAction;
        cacherToast();
        a.fn?.();
      } else refuser();
      return true;
    }
    if (F && maj) {
      if (!F[0]) return false;
      if (arb) $(F[0] > 0 ? "suiv" : "prec").click();
      else if (S.vue === "carte" && !ride && VOLETS[VL.i + F[0]]) versVolet(VL.i + F[0]);
      else {
        const i = PAGES.indexOf(ride?.cible || S.vue) + F[0];
        if (PAGES[i]) versPage(PAGES[i] === "carte" ? "possibles" : PAGES[i]);
        else buter(...F);
      }
      return true;
    }
    if (F) {
      aller(...F);
      return true;
    }
    if (k === "Enter") {
      if (!e) return false;
      const r = CL.r;
      if (CL.on && r) dernier = { ...centre(r), t: performance.now() };
      if (e.matches(".jq")) {
        if (MOB()) {
          $("parch").classList.add("ouverte");
          setTimeout(() => poser(depart(portee(), candidats(portee())), true), 60);
        } else versArbre(e.dataset.jq, e);
        return true;
      }
      if (e.matches(".cs")) {
        const c = bossSel();
        !c.b ? formQuete(null, c.d, c.h) : fait(c.b) ? versArbre(c.b.id, e) : JEU.combat(c.b.id);
        return true;
      }
      if (e.matches(".nd")) {
        const d = e.dataset;
        if (d.type === "g") formQuete(null, S.dom, d.noeud.slice(6));
        else if (d.type === "e")
          changerDom(domOf(parId(d.noeud)?.d) ? parId(d.noeud).d : S.dom, d.noeud);
        else {
          const b = courant("#fiche", candidats(portee()));
          if (b) poser(b);
        }
        return true;
      }
      return false;
    }
    if (k === "Escape") {
      if (MOB() && $("parch").classList.contains("ouverte")) {
        $("parch").classList.remove("ouverte");
        if (CL.on) poser(document.querySelector(".jq[aria-current]"), true);
        return true;
      }
      if (arb) {
        if (MOB() && S.sel) selectionner(null);
        else fermerArbre();
        return true;
      }
      if (S.vue === "journal" && S.q) {
        S.q = "";
        $("cherche").value = "";
        journal();
        return true;
      }
      if (S.vue !== "carte") {
        location.hash = VOLETS[VL.i];
        return true;
      }
      if (VL.i) {
        CL.on ? versVolet(0) : volet(0);
        return true;
      }
      document.activeElement?.blur?.();
      eteindre();
      return true;
    }
    if (arb && (k === "+" || k === "=")) {
      zoomer(1.2);
      return true;
    }
    if (arb && k === "-") {
      zoomer(0.83);
      return true;
    }
    if (arb && k === "c") {
      cadrer(true, true);
      return true;
    }
    if (arb && k === "f") {
      $("z-fond").click();
      return true;
    }
    if (k === "/") {
      if (arb) fermerArbre();
      if (S.vue !== "journal") {
        location.hash = "journal";
        setTimeout(() => $("cherche").focus(), G && !RM() ? 1100 : 60);
      } else $("cherche").focus();
      return true;
    }
    if (k === "n") {
      formQuete(null, arb ? S.dom : S.vue === "journal" ? S.fdom : "");
      return true;
    }
    if (!"asmv".includes(k) || rep) return false;
    const n = quete();
    if (CL.on && CL.r) dernier = { ...centre(CL.r), t: performance.now() };
    if (!n) {
      if (k === "m" && S.vue === "core" && !arb) {
        formProfil();
        return true;
      }
      if (k === "m" && S.vue === "boss" && !arb) {
        const c = bossSel();
        formQuete(null, c.d, c.h);
        return true;
      }
      if (S.vue === "carte" && !arb && !CL.on) {
        const P = portee();
        poser(depart(P, candidats(P)));
      } else refuser();
      return true;
    }
    if (k === "a") {
      if (n.k !== "b" && etat(n) === "verrou") refuser();
      JEU.tenter(n.id);
    } else if (k === "m") formQuete(n.id);
    else if (k === "s") {
      if (fait(n)) refuser();
      else suivre(n.id);
    } else if (n.prop && !fait(n)) {
      son("acquis");
      ecrire(
        n.id,
        Object.assign({}, S.Q[n.id], { prop: false }),
        n.k === "b" ? "Boss validé." : "Quête validée.",
      );
    } else refuser();
    return true;
  }
  /* Dans un champ de texte, les flèches déplacent d'abord le point d'insertion et ne sortent qu'au bord */
  const auBord = (c, [dx, dy]) => {
    if (c.selectionStart == null) return !dx;
    const s = c.selectionStart,
      l = c.value.length;
    if (s !== c.selectionEnd) return false;
    if (c.matches("textarea")) return dx + dy < 0 ? s === 0 : s === l;
    return !!dy || (dx < 0 ? s === 0 : s === l);
  };
  function toucheForme(e, k, F) {
    const c = e.target,
      d = dlgOuvert();
    if (d.id === "arene") {
      if (e.repeat && !F) {
        e.preventDefault();
        return;
      }
      if (JEU.touche(e, k)) {
        e.preventDefault();
        return;
      }
      if (F && !e.shiftKey) {
        e.preventDefault();
        aller(...F);
      }
      return;
    }
    if (d.id === "dlg-carnets") {
      if (F && !e.shiftKey) {
        e.preventDefault();
        aller(...F);
      }
      return;
    }
    if (d.id === "dlg-aide") {
      if (k === "?" || k === "h") {
        e.preventDefault();
        d.close();
      }
      return;
    }
    if (!F) {
      if (k === "Enter" && c.matches("select,input[type=date]")) {
        e.preventDefault();
        try {
          c.showPicker();
        } catch {}
      } else if (k === "Enter" && c.type === "checkbox") {
        e.preventDefault();
        c.click();
      }
      return;
    }
    if (e.shiftKey) return;
    const [dx, dy] = F;
    if (c.matches("select")) {
      let o = false;
      try {
        o = c.matches(":open");
      } catch {}
      if (o) return;
      e.preventDefault();
      if (dx) {
        const n = c.options.length;
        c.selectedIndex = (c.selectedIndex + dx + n) % n;
        c.dispatchEvent(new Event("change", { bubbles: true }));
      } else aller(0, dy);
      return;
    }
    if (c.type === "radio" && dx) return;
    if (c.matches("input:not([type=radio]):not([type=checkbox]),textarea") && !auBord(c, F)) return;
    e.preventDefault();
    aller(dx, dy);
  }
  document.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key,
      F = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[k],
      d = dlgOuvert();
    if (!k) return;
    if (e.metaKey || e.ctrlKey) {
      if (d && k === "Enter" && d.querySelector(".f-actes")) {
        e.preventDefault();
        d.querySelector("form").requestSubmit();
      }
      return;
    }
    if (e.altKey) return;
    appuie(k);
    if (k === "Tab") {
      CL.anc = null;
      allumer();
      return;
    }
    if (F && e.repeat) {
      const t = performance.now();
      if (t - CL.pas < (S.vue === "boss" ? 120 : 80)) {
        if (!e.target.matches?.("input,textarea")) e.preventDefault();
        return;
      }
      CL.pas = t;
    }
    if (d) {
      toucheForme(e, k, F);
      return;
    }
    const champ = e.target.closest?.("input,textarea,select");
    if (champ) {
      if (k === "Escape" || k === "Enter") {
        e.preventDefault();
        if (k === "Escape") {
          S.q = "";
          champ.value = "";
          journal();
        }
        champ.blur();
        CL.el = null;
        const P = portee();
        poser(
          depart(
            P,
            candidats(P).filter((x) => x !== champ),
          ),
        );
      } else if (F && auBord(champ, F)) {
        e.preventDefault();
        aller(...F);
      }
      return;
    }
    const dg = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (dg && !e.shiftKey) {
      e.preventDefault();
      if (dg[1] === "5") {
        allumer();
        S.carnets();
      } else versPage(PAGES[dg[1] - 1]);
      return;
    }
    if (touche(k, { F, maj: e.shiftKey, rep: e.repeat })) e.preventDefault();
  });
  /* La souris reprend la main dès qu'elle bouge vraiment (un défilement ne compte pas) */
  addEventListener(
    "pointermove",
    (e) => {
      const s = CL.souris;
      CL.souris = [e.screenX, e.screenY];
      if (CL.on && s && Math.hypot(e.screenX - s[0], e.screenY - s[1]) > 2) eteindre();
    },
    { passive: true },
  );
  addEventListener("pointerdown", eteindre, true);
  document.addEventListener("focusin", (e) => {
    if (!CL.on) {
      if (dlgOuvert()) aide();
      return;
    }
    const P = portee();
    if (e.target === CL.el || !candidats(P).includes(e.target)) {
      aide();
      return;
    }
    depuis(e.target);
    CL.el = e.target;
    CL.cle = cleDe(e.target, P);
    amener(e.target);
    aide();
  });
  document.querySelectorAll("dialog").forEach((d) =>
    d.addEventListener("close", () => {
      dessus(false);
      const k = CL.sous;
      CL.sous = "";
      if (CL.on) {
        CL.vu = null;
        CL.el = null;
        const P = portee();
        poser(parCle(k) || depart(P, candidats(P)), true);
      } else aide();
    }),
  );
  $("dlg-aide").addEventListener("click", (e) => {
    if (e.target === $("dlg-aide") || e.target.closest("#a-x")) $("dlg-aide").close();
  });
  document.addEventListener("click", () => setTimeout(aide, 0));
  $("aide-b").addEventListener("click", () => ouvrirDlg($("dlg-aide")));
  document.addEventListener("click", (e) => {
    const x = e.target.closest("[data-champ],[data-exploit]");
    if (!x) return;
    if (x.dataset.champ) {
      formProfil();
      const c = $(x.dataset.champ);
      c.focus();
      c.select?.();
    } else exploit(+x.dataset.exploit);
  });
  $("cherche").addEventListener("input", (e) => {
    S.q = e.target.value;
    if (S.q.trim() && S.filtre !== "tout") S.filtre = "tout";
    journal();
  });
  let largeur = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === largeur) return;
    largeur = innerWidth;
    onglet(ride?.cible || S.vue, true);
    if (S.vue === "boss") {
      viseurPos = null;
      boss();
    }
    if (S.vue === "journal") curseur(false);
    ambiance();
  });
  document.fonts?.ready.then(() => {
    onglet(ride?.cible || S.vue, true);
    if (S.vue === "boss") viser(false);
    if (S.vue === "journal") curseur(false);
  });
  addEventListener("hashchange", route);
  /* Sons du jeu : actifs dès le premier geste, un seul bouton pour couper, choix retenu */
  const son = (nom, o) => {
    if (S.son) SON.jouer(nom, o);
  };
  function basculeSon(v) {
    S.son = v ?? !S.son;
    SON.couper(!S.son);
    const b = $("son");
    b.setAttribute("aria-pressed", String(!!S.son));
    b.title = S.son ? "Couper les sons" : "Activer les sons";
    b.firstElementChild.className = `ti ti-volume${S.son ? "" : "-off"}`;
    if (v === undefined) {
      memo.set("boussole-son", S.son ? "1" : "0");
      son("acquis");
    }
  }
  basculeSon(memo.get("boussole-son") !== "0");
  /* les boutons d'action répondent, sauf ceux qui ont déjà leur propre bruit */
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(".btn,.pil,.fant,.petit,.vers,.ac-btn,.ac-zoom button");
      if (
        !b ||
        b.matches(".acq,.acquerir,[data-valide],[data-filtre],[data-noeud],[data-chap],#son")
      )
        return;
      son(b.matches(".or,.ocre") ? "valide" : "choix", { v: 0.8 });
    },
    true,
  );

  /* ---------- Mouvement : Lenis + GSAP ---------- */
  let lenis = null;
  if (!RM()) {
    lenis = new Lenis({ lerp: 0.14, smoothWheel: true });
    $("arbre").setAttribute("data-lenis-prevent", "");
    if (G) G.ticker.add((t) => lenis.raf(t * 1000));
  }
  if (G) {
    G.registerPlugin(ScrollTrigger);
    lenis?.on("scroll", ScrollTrigger.update);
    if (!RM()) {
      G.from(".titre h1 .l>span", {
        yPercent: 110,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.1,
        delay: 0.1,
      });
      G.from(".titre .ligne1, .titre p, .titre .actes", {
        opacity: 0,
        y: 14,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.08,
        delay: 0.5,
      });
    }
  }

  /* En-tête qui se range au défilement et revient quand on remonte (Glide p22) */
  (() => {
    const hd = document.querySelector(".menu");
    let y0 = scrollY;
    const maj = (y) => {
      if (hd.contains(document.activeElement)) {
        hd.classList.remove("cache");
        y0 = y;
        return;
      }
      if (Math.abs(y - y0) < 6) return;
      hd.classList.toggle("cache", y > y0 && y > 140);
      y0 = y;
    };
    if (lenis) lenis.on("scroll", (e) => maj(e.scroll));
    else addEventListener("scroll", () => maj(scrollY), { passive: true });
  })();
  /* ---------- Carnets : les autres pages, et la partie à emporter ou à restaurer ---------- */
  (() => {
    const D = $("dlg-carnets"),
      champ = $("c-fichier"),
      Z = $("c-confirme"),
      L = $("c-etat");
    let fichier = null;
    const ERREURS = {
      file: "Ce fichier est vide ou trop lourd.",
      format: "Ce fichier n’est pas une sauvegarde de la Boussole.",
      reseau: "La restauration a échoué. Ta partie n’a pas changé.",
    };
    const vider = () => {
      fichier = null;
      champ.value = "";
      Z.hidden = true;
    };
    const ouvrir = () => {
      vider();
      L.textContent = "";
      ouvrirDlg(D);
    };
    document.addEventListener("click", (e) => {
      if (e.target.closest("#carnets-b,[data-carnets]")) ouvrir();
    });
    D.addEventListener("click", (e) => {
      if (e.target === D) D.close();
    });
    /* Remplacer une partie ne se fait pas d'un seul geste : on dit d'abord ce qui sera perdu */
    champ.addEventListener("change", () => {
      fichier = champ.files[0] || null;
      if (!fichier) return;
      const n = tous().length;
      L.textContent = "";
      if (!n) {
        restaurer();
        return;
      }
      $("c-question").textContent =
        `Remplacer tes ${n} ${n > 1 ? "quêtes" : "quête"} par « ${fichier.name} » ? Télécharge ta partie avant si tu veux la garder.`;
      Z.hidden = false;
      $("c-non").focus();
    });
    $("c-non").addEventListener("click", () => {
      vider();
      $("c-fichier").focus();
    });
    $("c-oui").addEventListener("click", () => restaurer());
    async function restaurer() {
      const f = fichier;
      if (!f) return;
      vider();
      L.textContent = "Restauration en cours…";
      const r = await actions.restore(f).catch(() => ({ ok: false, error: "reseau" }));
      if (!r.ok) {
        L.textContent = ERREURS[r.error];
        refuser();
        return;
      }
      L.textContent = `${r.quests} quêtes restaurées.`;
      await store.sync();
      D.close();
      son("acquis");
      toast(`Partie restaurée : ${r.quests} quêtes.`);
    }
    S.carnets = ouvrir;
  })();

  /* ---------- Au doigt : glisser mène toujours au voisin ----------
   Une carte, un volet, une page, un boss, un domaine, une quête : même geste, même réponse. Le contenu suit le doigt, l'étiquette du voisin
   dit où tu vas, et passe à l'or quand le geste est gagné. */
  const SUITE = ["possibles", "boss", "journal", "core"],
    ICOV = { possibles: "bolt", boss: "swords", journal: "book-2", core: "user-star" },
    NOMV = { possibles: "Possibles", boss: "Les boss", journal: "Journal", core: "Cheikh Core" };
  const suiteDe = () => (S.vue === "carte" ? 0 : SUITE.indexOf(S.vue));
  function etiquette(d, cle) {
    const e = $("voisin"),
      a = Math.min(1, Math.abs(d) / 96);
    if (!d || !cle) {
      e.className = "voisin";
      return;
    }
    if (e.dataset.cle !== cle) {
      e.dataset.cle = cle;
      e.innerHTML = `<i class="ti ti-${ICOV[cle]}"></i><b>${NOMV[cle]}</b>`;
    }
    e.className = "voisin vu " + (d < 0 ? "dr" : "ga") + (e.dataset.or === "1" ? " or" : "");
    e.style.transform = `translateX(${((d < 0 ? 1 : -1) * (1 - a) * 100).toFixed(1)}%)`;
  }
  const armer = (oui) => {
    const e = $("voisin");
    e.dataset.or = oui ? "1" : "";
    e.classList.toggle("or", oui);
  };
  /* La page sort, la suivante entre du même mouvement : pas de rideau quand c'est la main qui tourne la page */
  function pageGlisse(cle, n, depuis = 0) {
    const a = $("vue-" + S.vue),
      page = cle === "possibles" ? "carte" : cle;
    memo.set("boussole-glisse", "1");
    son("page");
    const poser = () => {
      a.style.transform = "";
      if (page === "carte") volet(2, 0);
      history.pushState(null, "", "#" + cle);
      onglet(page);
      montrerPage(page);
      const b = $("vue-" + page);
      if (G && !RM())
        G.fromTo(
          b,
          { x: n * innerWidth * 0.6, opacity: 0.2 },
          {
            x: 0,
            opacity: 1,
            duration: 0.3,
            ease: "power3.out",
            overwrite: true,
            clearProps: "transform,opacity",
          },
        );
      arrive(page);
      etiquette(0);
    };
    if (!G || RM()) {
      poser();
      return;
    }
    G.fromTo(
      a,
      { x: depuis },
      { x: -n * innerWidth, duration: 0.15, ease: "power1.in", overwrite: true, onComplete: poser },
    );
  }
  const rappel = (e, d) => {
    etiquette(0);
    if (G && !RM())
      G.fromTo(
        e,
        { x: d },
        { x: 0, duration: 0.34, ease: "back.out(1.5)", overwrite: true, clearProps: "transform" },
      );
    else e.style.transform = "";
  };
  (() => {
    const libreP = () => MOB() && GESTE.R.pages && !arbreOuvert() && !dlgOuvert() && !ride;
    ["boss", "journal", "core"].forEach((p) => {
      const el = $("vue-" + p),
        aller = (d) => SUITE[suiteDe() - Math.sign(d)];
      GESTE.suivre(el, {
        souris: false,
        libre: () => libreP() && !$("parch").classList.contains("ouverte"),
        debut: () => G?.killTweensOf(el),
        arme: (oui) => {
          if (aller(-1) || aller(1)) armer(oui);
        },
        bouge: (d) => {
          const v = aller(d),
            x = v ? d * 0.82 : GESTE.elastique(d, 46);
          el.style.transform = `translateX(${x.toFixed(1)}px)`;
          etiquette(v ? d : 0, v);
        },
        fin: (n, d) => {
          const v = SUITE[suiteDe() + n];
          armer(false);
          if (n && v) pageGlisse(v, n, d * 0.82);
          else rappel(el, aller(d) ? d * 0.82 : GESTE.elastique(d, 46));
        },
      });
    });
    /* Volets : on repart d'où l'image est, même en plein mouvement ; après Possibles viennent les pages */
    let p0 = 0,
      vc = $("vue-carte");
    GESTE.suivre(vc, {
      libre: () => !arbreOuvert() && !dlgOuvert() && !ride,
      debut: () => {
        VL.tl?.kill();
        VL.tl = null;
        p0 = VL.p;
        document.querySelectorAll(".volet").forEach((v) => v.classList.remove("loin"));
      },
      arme: armer,
      bouge: (d) => {
        const p = p0 - d / innerWidth,
          page = p > 2 && MOB() && GESTE.R.pages;
        VL.p =
          p < 0
            ? -GESTE.elastique(-p * innerWidth, 50) / innerWidth
            : p > 2
              ? 2 + (page ? (p - 2) * 0.8 : GESTE.elastique((p - 2) * innerWidth, 50) / innerWidth)
              : p;
        voletPeindre();
        etiquette(page ? (2 - p) * innerWidth : 0, "boss");
      },
      fin: (n, d, v) => {
        const i = Math.max(0, Math.min(2, Math.round(p0)));
        armer(false);
        if (n) memo.set("boussole-glisse", "1");
        amorceFin();
        if (n > 0 && i === 2 && MOB() && GESTE.R.pages) {
          const x = (2 - VL.p) * innerWidth;
          VL.p = 2;
          voletPeindre();
          pageGlisse("boss", 1, x);
          return;
        }
        etiquette(0);
        volet(i + n, n ? Math.max(0.24, 0.5 - Math.abs(v) * 0.16) : 0.34);
      },
    });
    /* Paquet de domaines : la carte colle au doigt, un geste vif en passe plusieurs */
    const pas = () => ($("domaines").firstElementChild?.offsetWidth || 340) * 0.84;
    let c0 = 0;
    GESTE.suivre($("domaines"), {
      largeur: pas,
      debut: () => {
        PAQ.tw?.kill();
        c0 = PAQ.pos;
      },
      bouge: (d) => {
        PAQ.pos = c0 - d / pas();
        paquetPeindre();
      },
      fin: (n, d, v) => {
        const net = Math.round(c0),
          i = Math.round(PAQ.pos),
          saut = Math.abs(v) > 1.1 ? n * Math.min(3, Math.round(Math.abs(v) * 0.9)) : 0;
        tourner(i === net ? net + n + saut : i + saut);
        GESTE.vibrer(5);
      },
    });
    /* Boss : on passe d'un domaine à l'autre en glissant sur la créature ou son nom */
    const vise = (n) => {
        const c = bossSel(),
          i = DOM.findIndex((x) => x.id === c.d) + n;
        return DOM[i] && { d: DOM[i].id, h: c.h };
      },
      bouts = () => [$("bs-img").querySelector(".bs-cr"), $("bs-vie")].filter(Boolean);
    [$("bs-img"), $("bs-vie")].forEach((el) =>
      GESTE.suivre(el, {
        souris: false,
        libre: (t, s) => MOB() && !!vise(-s),
        bouge: (d) =>
          bouts().forEach((e, k) => {
            e.style.transform = `translateX(${(d * (k ? 0.55 : 0.9)).toFixed(1)}px)`;
            e.style.opacity = Math.max(0.25, 1 - Math.abs(d) / 420);
          }),
        fin: (n) => {
          const c = n && vise(n),
            L = bouts(),
            net = () =>
              bouts().forEach((e) => {
                e.style.transform = "";
                e.style.opacity = "";
              });
          if (!G || RM()) {
            net();
            if (c) choisirBoss(c.d, c.h);
            return;
          }
          if (!c) {
            G.to(L, {
              x: 0,
              opacity: 1,
              duration: 0.28,
              ease: "back.out(1.5)",
              overwrite: true,
              clearProps: "transform,opacity",
            });
            return;
          }
          G.to(L, {
            x: -n * innerWidth * 0.7,
            opacity: 0,
            duration: 0.13,
            ease: "power1.in",
            overwrite: true,
            onComplete: () => {
              choisirBoss(c.d, c.h);
              G.killTweensOf(bouts());
              net();
              G.fromTo(
                bouts(),
                { x: n * innerWidth * 0.5, opacity: 0 },
                {
                  x: 0,
                  opacity: 1,
                  duration: 0.28,
                  ease: "power3.out",
                  overwrite: true,
                  clearProps: "transform,opacity",
                },
              );
            },
          });
        },
      }),
    );
    /* Fiches du bas : vers le bas pour fermer ; de côté, la quête voisine de la liste */
    const feuille = (el, fermer) =>
      GESTE.suivre(el, {
        axe: "y",
        souris: false,
        largeur: () => el.offsetHeight * 1.2,
        libre: (t, s) => MOB() && s > 0 && el.classList.contains("ouverte"),
        debut: () => {
          el.style.transition = "none";
        },
        bouge: (d) => {
          el.style.transform = `translateY(${Math.max(0, d)}px)`;
        },
        fin: (n) => {
          el.style.transition = "";
          requestAnimationFrame(() => {
            el.style.transform = "";
            if (n < 0) fermer();
          });
        },
      });
    feuille($("parch"), () => $("parch").classList.remove("ouverte"));
    feuille($("fiche"), () => selectionner(null));
    const listeQ = () =>
      [...document.querySelectorAll("#liste-journal .jq")].map((b) => b.dataset.jq);
    GESTE.suivre($("parch"), {
      souris: false,
      libre: (t, s) => {
        const L = listeQ(),
          i = L.indexOf(S.jsel);
        return MOB() && !!L[i - s];
      },
      bouge: (d) => {
        const c = $("parch").querySelector(".parch-c");
        c.style.transform = `translateX(${d * 0.8}px)`;
        c.style.opacity = Math.max(0.3, 1 - Math.abs(d) / 360);
      },
      fin: (n, d) => {
        const L = listeQ(),
          q = n && L[L.indexOf(S.jsel) + n],
          c = $("parch").querySelector(".parch-c"),
          net = (e) => {
            e.style.transform = "";
            e.style.opacity = "";
          };
        net(c);
        if (!q) {
          if (G && !RM())
            G.fromTo(
              c,
              { x: d * 0.8 },
              { x: 0, duration: 0.26, ease: "back.out(1.4)", clearProps: "transform" },
            );
          return;
        }
        choisirQuete(q);
        const e = $("parch").querySelector(".parch-c");
        if (G && !RM())
          G.fromTo(
            e,
            { x: n * 120, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.24,
              ease: "power3.out",
              overwrite: true,
              clearProps: "transform,opacity",
            },
          );
      },
    });
    /* Arbre : le bandeau du haut se glisse pour changer de domaine */
    GESTE.suivre(document.querySelector(".ac-haut"), {
      souris: false,
      fin: (n) => {
        if (n) $(n > 0 ? "suiv" : "prec").click();
      },
    });
  })();
  /* Première visite au doigt : la carte bouge d'elle-même, une seule fois */
  function amorceFin() {
    $("amorce").hidden = true;
  }
  function amorce() {
    if (
      !MOB() ||
      !matchMedia("(pointer:coarse)").matches ||
      memo.get("boussole-glisse") ||
      S.vue !== "carte" ||
      VL.i ||
      arbreOuvert() ||
      dlgOuvert()
    )
      return;
    $("amorce").hidden = false;
    if (G && !RM()) {
      document.querySelectorAll(".volet").forEach((v) => v.classList.remove("loin"));
      VL.tl = G.timeline({
        onUpdate: voletPeindre,
        onComplete: () => {
          VL.tl = null;
          if (!VL.i) voletPose();
        },
      })
        .to(VL, { p: 0.16, duration: 0.5, ease: "power2.inOut" })
        .to(VL, { p: 0, duration: 0.5, ease: "back.out(1.6)" });
    }
    setTimeout(amorceFin, 6000);
  }
  setTimeout(amorce, 2600);

  /* ---------- Réglages des gestes : ils suivent ton compte, pas ton téléphone ---------- */
  const lireG = (v) => {
    if (v && GESTE.NIV[v.sens]) GESTE.R.sens = v.sens;
    ["vibre", "pages"].forEach((k) => {
      if (typeof v?.[k] === "boolean") GESTE.R[k] = v[k];
    });
  };
  try {
    lireG(JSON.parse(memo.get("boussole-gestes") || "null"));
  } catch {}
  function peindreG() {
    document
      .querySelectorAll("#g-sens button")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sens === GESTE.R.sens)));
    $("g-pages").checked = GESTE.R.pages;
    $("g-vibre").checked = GESTE.R.vibre;
    $("essai").style.setProperty("--s", Math.round(GESTE.NIV[GESTE.R.sens].d * innerWidth) + "px");
  }
  async function reglerG(v) {
    lireG({ ...GESTE.R, ...v });
    memo.set("boussole-gestes", JSON.stringify(GESTE.R));
    peindreG();
    ecritures++;
    sauve();
    try {
      await store.doc("profil/gestes").set({ ...GESTE.R });
    } catch {
      toast("Réglage gardé sur ce téléphone seulement.");
    } finally {
      ecritures--;
      sauve();
    }
  }
  (() => {
    const D = $("dlg-gestes"),
      J = $("jeton"),
      L = $("essai-l");
    D.addEventListener("click", (e) => {
      if (e.target === D || e.target.closest("#g-x")) {
        D.close();
        return;
      }
      const b = e.target.closest("[data-sens]");
      if (b) {
        reglerG({ sens: b.dataset.sens });
        GESTE.vibrer(7);
        L.textContent = "Essaie : glisse le jeton comme tu tournerais une page.";
      }
    });
    $("g-pages").addEventListener("change", (e) => reglerG({ pages: e.target.checked }));
    $("g-vibre").addEventListener("change", (e) => {
      reglerG({ vibre: e.target.checked });
      GESTE.vibrer(12);
    });
    $("g-vibre").closest("label").hidden = !navigator.vibrate;
    GESTE.suivre($("essai"), {
      debut: () => G?.killTweensOf(J),
      arme: (oui) => $("essai").classList.toggle("or", oui),
      bouge: (d) => {
        const m = $("essai").clientWidth / 2 - 34;
        J.style.transform = `translateX(${Math.max(-m, Math.min(m, d))}px)`;
      },
      fin: (n, d) => {
        const s = GESTE.NIV[GESTE.R.sens].d * innerWidth;
        L.textContent = n
          ? Math.abs(d) < s
            ? "Compté : petit coup sec, la page tourne."
            : "Compté : la page tourne."
          : `Pas assez : encore ${Math.max(1, Math.round(s - Math.abs(d)))} px, ou un coup plus sec.`;
        const x = new DOMMatrix(getComputedStyle(J).transform).m41;
        if (G && !RM())
          G.fromTo(
            J,
            { x },
            { x: 0, duration: 0.4, ease: "back.out(1.7)", clearProps: "transform" },
          );
        else J.style.transform = "";
      },
    });
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-gestes]")) {
        amorceFin();
        peindreG();
        L.textContent = "Essaie : glisse le jeton comme tu tournerais une page.";
        ouvrirDlg(D);
      }
    });
  })();

  const JEU = createFight({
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
    oublierPointeur: () => {
      dernier.t = 0;
    },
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
  });
  route();

  /* ---------- Données sauvegardées ---------- */
  /* Au réveil, une écriture en cours garde la main ; sinon, l'écran suit la base. */
  function branche() {
    store.collection("quetes").onSnapshot((s) => {
      const debut = !S.ok;
      S.Q = Object.fromEntries(s.docs.map((x) => [x.id, x.data()]));
      S.ok = true;
      S.lent = false;
      tout();
      if (debut && S.dom && !$("arbre").hidden) {
        VUES.delete(S.dom);
        arbre(true);
      }
    });
    JEU.branche();
    store.doc("profil/domaines").onSnapshot((s) => {
      if (!s.exists) return;
      const mots = s.data();
      for (const d of DOM) Object.assign(d, mots[d.id]);
      if (S.ok) tout();
    });
    store.doc("profil/suivi").onSnapshot((s) => {
      const v = s.exists ? s.data().id || "" : "";
      if (v !== S.suivi) {
        S.suivi = v;
        if (S.ok) tout();
      }
    });
    store.doc("profil/gestes").onSnapshot((s) => {
      if (s.exists) {
        lireG(s.data());
        memo.set("boussole-gestes", JSON.stringify(GESTE.R));
        if ($("dlg-gestes").open) peindreG();
      }
    });
    store.doc("profil/core").onSnapshot((s) => {
      S.core = s.exists ? s.data() : {};
      if (S.vue === "core") core();
    });
  }
  branche();
  /* De retour sur l'onglet : ce qui a changé sur un autre appareil arrive à l'écran */
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) store.sync().catch(() => {});
  });
}
