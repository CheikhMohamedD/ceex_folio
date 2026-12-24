/* La houle de circuits. Un seul vocabulaire (trace à 45°, pastille, anneau, via, puce) dessiné par le code,
   qui sert à la fois de décor (la mer, la déferlante) et d'habillage (cadres, panneaux, lien, rideau).
   Sur la carte, ce n'est pas un motif : un câble par domaine, un tronçon par quête. L'or remonte depuis la base à mesure que tu avances. */
export const ONDE = (() => {
  const C = {
    nuit: "#14223a",
    nuit2: "#0c1628",
    fond: "#102039",
    creux: "#132b46",
    corps: "#18395a",
    lame: "#1f5a6b",
    ecume: "#7fa9b4",
    creme: "#efe3cb",
    or: "#eab04c",
    ocre: "#e08a2c",
    dort: "#4d7191",
  };
  const alea = (g) => () => (g = (g * 9301 + 49297) % 233280) / 233280;

  /* Décale une ligne brisée de d, à droite du sens de parcours, en gardant l'écart constant dans les coudes. Un segment trop court pour le rayon disparaît. */
  function decale(pts, d) {
    let L = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x, y] = pts[i],
        [X, Y] = pts[i + 1],
        l = Math.hypot(X - x, Y - y);
      if (l < 0.01) continue;
      const ux = (X - x) / l,
        uy = (Y - y) / l;
      L.push({ ux, uy, x: x - uy * d, y: y + ux * d, X: X - uy * d, Y: Y + ux * d });
    }
    for (let tour = 0; tour < 40; tour++) {
      const V = [[L[0].x, L[0].y]];
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i],
          b = L[i + 1],
          det = a.ux * b.uy - a.uy * b.ux;
        if (Math.abs(det) < 1e-6) {
          V.push([b.x, a.uy ? b.y : a.y]);
          continue;
        }
        const t = ((b.x - a.x) * b.uy - (b.y - a.y) * b.ux) / det;
        V.push([a.x + a.ux * t, a.y + a.uy * t]);
      }
      const z = L[L.length - 1];
      V.push([z.X, z.Y]);
      let pire = -1,
        val = -0.01;
      for (let i = 1; i < L.length - 1; i++) {
        const s = (V[i + 1][0] - V[i][0]) * L[i].ux + (V[i + 1][1] - V[i][1]) * L[i].uy;
        if (s < val) {
          val = s;
          pire = i;
        }
      }
      if (pire < 0) return V;
      L.splice(pire, 1);
      for (let i = 0; i < L.length - 1; i++)
        if (
          Math.abs(L[i].ux * L[i + 1].uy - L[i].uy * L[i + 1].ux) < 1e-6 &&
          L[i].ux * L[i + 1].ux + L[i].uy * L[i + 1].uy > 0
        ) {
          L[i].X = L[i + 1].X;
          L[i].Y = L[i + 1].Y;
          L.splice(i + 1, 1);
          i--;
        }
    }
    return pts;
  }
  const longueur = (p) => {
    let l = 0;
    for (let i = 1; i < p.length; i++)
      l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return l;
  };
  /* Morceau d'une ligne brisée entre deux abscisses */
  function coupe(p, a, b) {
    const o = [];
    let s = 0;
    for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i - 1],
        [X, Y] = p[i],
        l = Math.hypot(X - x, Y - y) || 1e-6,
        e = s + l;
      if (e >= a && s <= b) {
        const t0 = Math.max(0, (a - s) / l),
          t1 = Math.min(1, (b - s) / l);
        if (!o.length) o.push([x + (X - x) * t0, y + (Y - y) * t0]);
        o.push([x + (X - x) * t1, y + (Y - y) * t1]);
      }
      s = e;
      if (s > b) break;
    }
    return o;
  }
  const point = (p, a) => {
    const c = coupe(p, 0, a);
    return c[c.length - 1] || p[0];
  };

  /* ----- Le vocabulaire ----- */
  const trait = (c, p, col, w) => {
    if (p.length < 2) return;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke();
  };
  const rond = (c, [x, y], r, plein, bord, w) => {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = plein;
    c.fill();
    if (bord) {
      c.strokeStyle = bord;
      c.lineWidth = w || 1.8;
      c.stroke();
    }
  };
  const anneau = (c, p, r, col, fond) => {
    rond(c, p, r, fond, col, 2);
    rond(c, p, r * 0.42, col);
  };
  const vias = (c, x, y, n, dx, dy, r, col) => {
    for (let i = 0; i < n; i++) rond(c, [x + dx * i, y + dy * i], r, col);
  };
  const forme = (c, p, col) => {
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fillStyle = col;
    c.fill();
  };
  function puce(c, x, y, n, m, pas, cols, g) {
    const r = alea(g);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        if (r() > 0.16)
          rond(c, [x + i * pas, y + j * pas], pas * 0.3, cols[Math.floor(r() * cols.length)]);
  }

  function toile(cv, w, h) {
    const d = Math.min(2, devicePixelRatio || 1),
      W = Math.round(w * d),
      H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      cv.style.width = w + "px";
      cv.style.height = h + "px";
    }
    const c = cv.getContext("2d");
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  }

  /* Crête d'une lame : paliers et rampes à 45°, jamais deux fois la même */
  function crete(w, y, amp, pas, g) {
    const r = alea(g),
      p = [[-60, y]];
    let x = -60 + pas * r() * 0.5,
      bas = y,
      haut = false;
    while (x < w + 60) {
      p.push([x, bas]);
      const a = amp * (0.45 + r() * 0.55),
        n = haut ? y + amp * 0.12 * (r() - 0.5) : y - a;
      p.push([(x += Math.abs(n - bas)), n]);
      bas = n;
      haut = !haut;
      x += pas * (haut ? 0.3 + r() * 0.5 : 0.5 + r() * 0.9);
    }
    p.push([w + 60, bas]);
    return p;
  }

  /* Une lame de fond : silhouette pleine, traces parallèles à la crête, coupées en tronçons terminés par une pastille */
  function lame(cv, w, h, o) {
    const c = toile(cv, w, h),
      r = alea(o.g + 11),
      k = crete(w, o.y, o.amp, o.pas, o.g);
    forme(c, [...k, [w + 60, h + 10], [-60, h + 10]], o.fond);
    if (o.bord) trait(c, k, o.bord, 2.4);
    for (let i = 0; i < o.n; i++) {
      const p = decale(k, 11 + i * o.gap),
        L = longueur(p);
      let s = r() * 160 * (i ? 1 : 0);
      while (s < L) {
        const l = 110 + r() * 420,
          e = Math.min(L, s + l),
          q = coupe(p, s, e);
        trait(c, q, o.trait, o.w || 2);
        rond(c, q[0], 3.1, o.fond, o.trait, 1.7);
        const f = q[q.length - 1];
        if (r() > 0.55) {
          const t = 12 + r() * 20,
            u = [f, [f[0] + t, f[1] + t], [f[0] + t, f[1] + t + 8 + r() * 18]];
          trait(c, u, o.trait, o.w || 2);
          rond(c, u[2], 3.4, o.noeud, o.trait, 1.7);
        } else rond(c, f, 3.4, o.noeud, o.trait, 1.7);
        s = e + 26 + r() * 150 * (i / o.n + 0.4);
      }
    }
    const y0 = o.y + 20 + o.n * o.gap;
    for (let x = 40 + r() * 80; x < w; x += 150 + r() * 260) {
      const y = y0 + r() * Math.max(10, h - y0 - 40),
        t = r();
      if (t < 0.4) vias(c, x, y, 4 + Math.floor(r() * 6), 8, 0, 1.5, o.trait);
      else if (t < 0.62) puce(c, x, y, 5, 5, 8, o.puce, Math.floor(x));
      else if (t < 0.8) anneau(c, [x, y], 7, o.trait, o.fond);
      else {
        trait(
          c,
          [
            [x, y],
            [x + 34, y],
          ],
          o.pil,
          7,
        );
        trait(
          c,
          [
            [x, y + 13],
            [x + 34, y + 13],
          ],
          o.pil,
          7,
        );
      }
    }
  }

  /* La déferlante. Elle entre par la gauche au ras de l'eau, passe sous l'anneau des domaines, monte à droite, se referme au-dessus : l'anneau est dans le tube. */
  function trajet(o) {
    const { cx, cy, a } = o,
      b = o.b || a,
      k = 0.414,
      ys = cy + b;
    if (o.mob)
      return [
        [-30, ys + 4],
        [cx - a * 0.7, ys + 4],
        [cx - a * 0.7 + 4, ys],
        [cx + a * k, ys],
        [cx + a, ys - a * (1 - k)],
        [cx + a, cy - b + a * (1 - k)],
        [cx + a * k, cy - b],
        [cx - a * k, cy - b],
        [cx - a, cy - b + a * (1 - k)],
        [cx - a, cy - b * 0.1],
      ];
    return [
      [-40, ys],
      [cx + a * k, ys],
      [cx + a, cy + b - a * (1 - k)],
      [cx + a, cy - b + a * (1 - k)],
      [cx + a * k, cy - b],
      [cx - a * k, cy - b],
      [cx - a, cy - b + a * (1 - k)],
      [cx - a, cy + b * 0.12],
    ];
  }
  /* cables : [{id, q: [{id, e: 'fait'|'dispo'|'verrou', b}]}], rangé du bord intérieur vers le large */
  function deferlante(cv, w, h, o) {
    const c = toile(cv, w, h),
      r = alea(41),
      base = trajet(o),
      gap = o.gap,
      par = o.par || 3,
      voies = [];
    let d = o.d0 || 9;
    o.cables.forEach((cb, i) => {
      const n = Math.max(1, Math.ceil(cb.q.length / par));
      for (let j = 0; j < n; j++) {
        voies.push({ d, dom: cb.id, q: cb.q.filter((_, k) => k % n === j), i, j, n });
        d += gap;
      }
      d += gap * 0.8;
    });
    const T = d + 8,
      bord = decale(base, T);
    /* corps : deux aplats, la lèvre finit en marches */
    const lv = (p) => {
      const L = longueur(p);
      return coupe(p, 0, L * (o.mob ? 0.9 : 0.865));
    };
    const ext = lv(bord),
      int = lv(base),
      mi = lv(decale(base, T * 0.42)),
      pas = (a, b) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          vx = -(b[1] - a[1]) / l,
          vy = (b[0] - a[0]) / l,
          se = vy < 0 ? -1 : 1,
          S = [0, 26, 8, 40, 16, 48, 22, 0],
          o = [],
          n = S.length;
        for (let i = 0; i < n; i++)
          for (const t of [i / n, (i + 1) / n])
            o.push([
              a[0] + (b[0] - a[0]) * t + vx * se * S[i],
              a[1] + (b[1] - a[1]) * t + vy * se * S[i],
            ]);
        return o;
      };
    forme(
      c,
      [...int, ...pas(int[int.length - 1], ext[ext.length - 1]), ...ext.slice().reverse()],
      C.corps,
    );
    forme(c, [...int, ...mi.slice().reverse()], C.lame);
    if (o.nappe) o.nappe(c, C);
    const plan = [];
    voies.forEach((v) => {
      const p = decale(base, v.d),
        L = longueur(p),
        fin = L * (o.mob ? 0.97 : 0.985) - v.j * 17 - (v.i % 3) * 46 - r() * 26,
        n = Math.max(1, v.q.length),
        deb = 30 + (v.i % 4) * 22 + v.j * 9;
      for (let s = 0; s < n; s++) {
        const q = v.q[s],
          A = s ? deb + (fin - deb) * (s / n + (v.i % 2 ? 0.012 : -0.012)) : -10,
          B = s === n - 1 ? fin : deb + (fin - deb) * ((s + 1) / n + (v.i % 2 ? 0.012 : -0.012)),
          m = coupe(p, A + (s ? 9 : 0), B),
          e = q?.e || "vide";
        plan.push({ v, q, p: m, e, s, dernier: s === n - 1 });
      }
    });
    const co = { fait: C.or, dispo: C.creme, verrou: C.dort, vide: C.dort };
    plan.forEach((t) => {
      const on = !o.vif || o.vif === t.v.dom;
      c.globalAlpha = on ? (o.vif ? 1 : t.e === "vide" ? 0.45 : t.e === "verrou" ? 0.75 : 1) : 0.2;
      trait(
        c,
        t.p,
        o.vif && on && t.e !== "fait" && t.e !== "dispo" ? C.ecume : co[t.e],
        (t.e === "fait" ? 3.2 : 2.1) + (o.vif && on ? 0.8 : 0),
      );
    });
    plan.forEach((t) => {
      const on = !o.vif || o.vif === t.v.dom;
      c.globalAlpha = on ? 1 : 0.3;
      const f = t.p[t.p.length - 1];
      if (!f) return;
      if (t.q?.b) anneau(c, f, 6.4, co[t.e], C.nuit2);
      else
        rond(
          c,
          f,
          t.dernier ? 4 : 3.4,
          t.e === "fait" ? C.or : t.e === "dispo" ? C.lame : C.nuit2,
          co[t.e],
          1.8,
        );
    });
    c.globalAlpha = 1;
    /* embruns : ce qui tombe de la lèvre */
    const z = base[base.length - 1];
    for (let i = 0; i < (o.mob ? 9 : 26); i++) {
      const x = z[0] - T * r() * 1.05 - 6,
        y = cyLevre(o, z) + r() * o.a * 0.95,
        t = 8 + r() * 16;
      if (r() > 0.5) {
        trait(
          c,
          [
            [x, y],
            [x - t, y + t],
            [x - t, y + t + 10 + r() * 16],
          ],
          C.creme,
          2,
        );
        rond(c, [x - t, y + t + 14 + r() * 4], 3.4, C.lame, C.creme, 1.7);
        rond(c, [x, y], 2.6, C.creme);
      } else vias(c, x, y, 2 + Math.floor(r() * 4), -7, 7, 1.5, C.creme);
    }
    return { plan, T, voies };
  }
  const cyLevre = (o, z) => z[1] - o.a * 0.1;

  return {
    C,
    alea,
    decale,
    coupe,
    longueur,
    point,
    trait,
    rond,
    anneau,
    vias,
    puce,
    forme,
    toile,
    crete,
    lame,
    deferlante,
    trajet,
  };
})();
