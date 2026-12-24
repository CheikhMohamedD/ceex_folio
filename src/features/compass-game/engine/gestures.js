/* Un seul moteur de glissement, pour toute la Boussole.
   Ce qui le rend fiable au pouce :
   - il suit le doigt dès 7 px et accepte un départ en biais (le pouce trace un arc, pas une ligne) ;
   - il mesure la vitesse sur les 100 dernières millisecondes, pas sur tout le geste : un petit coup sec suffit ;
   - une fois l'axe décidé, le navigateur ne peut plus reprendre le geste (touchmove non passif) ;
   - la zone la plus profonde gagne : une carte glisse avant sa page, une liste horizontale défile avant tout le reste.
   Trois sensibilités : d = part de la largeur à parcourir, v = vitesse (px/ms) d'un coup sec. */
export const GESTE = (() => {
  const NIV = {
    douce: { d: 0.3, v: 0.55 },
    normale: { d: 0.17, v: 0.26 },
    vive: { d: 0.09, v: 0.13 },
  };
  const R = { sens: "normale", vibre: true, pages: true };
  const BORD = 16;
  let proprio = null,
    bloque = 0;
  const vibrer = (n) => {
    if (R.vibre)
      try {
        navigator.vibrate?.(n);
      } catch {}
  };
  /* Un glissé ne déclenche jamais le bouton sur lequel il a commencé */
  addEventListener(
    "click",
    (e) => {
      if (e.isTrusted && performance.now() < bloque) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  /* Une zone qui défile déjà dans ce sens garde le geste */
  function defile(t, fin, axe, s) {
    for (let n = t; n && n !== fin && n !== document.body; n = n.parentElement) {
      const x = axe === "x",
        plus = x ? n.scrollWidth - n.clientWidth : n.scrollHeight - n.clientHeight;
      if (plus < 4 || !/auto|scroll/.test(getComputedStyle(n)[x ? "overflowX" : "overflowY"]))
        continue;
      const p = x ? n.scrollLeft : n.scrollTop;
      if (s < 0 ? p < plus - 2 : p > 2) return true;
    }
    return false;
  }
  /* o : axe 'x' ou 'y', libre(cible, sens) dit si la zone accepte, debut(), bouge(d), fin(n, d, v), arme(oui, sens), niveau(), largeur() ; n = 1 vers la suite, -1 vers le précédent, 0 retour */
  function suivre(el, o) {
    const x = (o.axe || "x") === "x";
    let g = null;
    if (!el) return;
    const seuil = () => NIV[o.niveau?.() || R.sens],
      large = () => o.largeur?.() || (x ? innerWidth : innerHeight);
    const poser = (X, Y, t, id) => {
      g = { X, Y, t, id, ok: false, s: 0, d: 0, ech: [], arme: false };
    };
    function bouger(X, Y, e) {
      const dx = X - g.X,
        dy = Y - g.Y,
        a = x ? dx : dy,
        b = Math.abs(x ? dy : dx),
        A = Math.abs(a),
        T = e?.timeStamp || performance.now();
      if (!g.ok) {
        if (proprio && proprio !== g) {
          g = null;
          return;
        }
        if (Math.max(A, b) < 7) return;
        const s = Math.sign(a);
        if (A >= b * (x ? 0.72 : 1.05)) {
          if (defile(g.t, el, x ? "x" : "y", s) || (o.libre && !o.libre(g.t, s))) {
            g = null;
            return;
          }
          g.ok = true;
          g.s = s;
          proprio = g;
          o.debut?.(s);
        } else if (b > 14) {
          g = null;
          return;
        } else return;
      }
      if (e?.cancelable) e.preventDefault();
      g.d = a - g.s * 7;
      g.ech.push([T, a]);
      while (g.ech.length > 2 && T - g.ech[0][0] > 100) g.ech.shift();
      const arme = Math.abs(g.d) > seuil().d * large();
      if (arme !== g.arme) {
        g.arme = arme;
        if (arme) vibrer(7);
        o.arme?.(arme, Math.sign(g.d));
      }
      o.bouge?.(g.d);
    }
    function lacher(annule, e) {
      if (!g) return;
      const h = g;
      g = null;
      if (proprio === h) proprio = null;
      if (!h.ok) return;
      bloque = performance.now() + 320;
      const E = h.ech,
        z = E[E.length - 1],
        T = e?.timeStamp || performance.now(),
        v = E.length > 1 && T - z[0] < 90 ? (z[1] - E[0][1]) / Math.max(8, z[0] - E[0][0]) : 0,
        k = seuil();
      let n = 0;
      if (!annule) {
        if (Math.abs(v) > k.v && Math.sign(v) === Math.sign(h.d) && Math.abs(h.d) > 10)
          n = -Math.sign(h.d);
        else if (h.arme && !(Math.sign(v) !== Math.sign(h.d) && Math.abs(v) > 0.3))
          n = -Math.sign(h.d);
      }
      o.arme?.(false, 0);
      o.fin?.(n, h.d, annule ? 0 : v);
    }
    const champ = (t) => t.closest?.("input,textarea,select,[contenteditable]");
    el.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length > 1) {
          lacher(true);
          return;
        }
        if (champ(e.target)) return;
        const t = e.changedTouches[0];
        /* Au ras du bord, le geste appartient au téléphone : c'est son « retour » */
        if (x && (t.clientX < BORD || t.clientX > innerWidth - BORD)) return;
        poser(t.clientX, t.clientY, e.target, t.identifier);
      },
      { passive: true },
    );
    el.addEventListener(
      "touchmove",
      (e) => {
        if (!g) return;
        const t = [...e.changedTouches].find((q) => q.identifier === g.id);
        if (t) bouger(t.clientX, t.clientY, e);
      },
      { passive: false },
    );
    el.addEventListener("touchend", (e) => lacher(false, e));
    el.addEventListener("touchcancel", () => lacher(true));
    if (o.souris === false) return;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button || champ(e.target)) return;
      poser(e.clientX, e.clientY, e.target, e.pointerId);
    });
    addEventListener("pointermove", (e) => {
      if (g && e.pointerType !== "touch" && e.pointerId === g.id) {
        if (!e.buttons) {
          lacher(true);
          return;
        }
        bouger(e.clientX, e.clientY, e);
      }
    });
    addEventListener("pointerup", (e) => {
      if (g && e.pointerType !== "touch" && e.pointerId === g.id) lacher(false, e);
    });
    el.addEventListener("dragstart", (e) => {
      if (g) e.preventDefault();
    });
  }
  /* Résistance au bout : on sent la limite sans être bloqué */
  const elastique = (d, m = 90) => Math.sign(d) * m * (1 - Math.exp(-Math.abs(d) / (m * 2.2)));
  return { R, NIV, suivre, elastique, vibrer };
})();
