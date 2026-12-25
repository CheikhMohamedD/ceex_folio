/* Effets : l'affiche 3D de l'accueil et les braises des arbres. Rien ici n'est nécessaire : sans WebGL, la page garde ses images. */
import * as T from "three";
import { SON } from "./sounds.js";

/* Les couleurs et les textures sont peintes telles quelles : pas de conversion automatique. */
T.ColorManagement.enabled = false;

export const FX = (() => {
  const reduce = () =>
    document.documentElement.hasAttribute("data-reduce-motion") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = (() => {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
    } catch {
      return false;
    }
  })();
  const charge = (src) =>
    new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ok(null);
      im.src = src;
    });

  /* Image recadrée au carré dans un canvas 512 (texture propre, puissance de deux) */
  function carre(im, n = 512) {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d");
    if (im) {
      const s = Math.min(im.width, im.height);
      x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, n, n);
    } else {
      x.fillStyle = "#22324f";
      x.fillRect(0, 0, n, n);
    }
    const t = new T.CanvasTexture(c);
    t.minFilter = T.LinearFilter;
    return t;
  }
  /* Forme de bulle irrégulière, bords flous : le shader la seuille pour l'ouvrir ou la fermer */
  function masque(graine) {
    let g = graine * 9301 + 49297;
    const rnd = () => (g = (g * 9301 + 49297) % 233280) / 233280;
    const n = 256,
      c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, n, n);
    x.fillStyle = "#fff";
    const k = 7 + Math.floor(rnd() * 3),
      pts = [],
      a0 = rnd() * Math.PI;
    for (let i = 0; i < k; i++) {
      const a = a0 + ((i + (rnd() - 0.5) * 0.5) / k) * Math.PI * 2,
        r = n * (0.36 + rnd() * 0.07);
      pts.push([n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r]);
    }
    x.beginPath();
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % k];
      for (let s = 0; s < 6; s++) {
        const t = s / 6,
          j = s ? (rnd() - 0.5) * 7 : 0;
        const px = p[0] + (q[0] - p[0]) * t + j,
          py = p[1] + (q[1] - p[1]) * t + j;
        s || i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
    });
    x.closePath();
    x.fill();
    /* flou universel : réduire puis agrandir (le filtre canvas manque sur certains Safari) */
    const p = document.createElement("canvas");
    p.width = p.height = 40;
    p.getContext("2d").drawImage(c, 0, 0, 40, 40);
    const o = document.createElement("canvas");
    o.width = o.height = n;
    const ox = o.getContext("2d");
    ox.imageSmoothingEnabled = true;
    ox.drawImage(p, 0, 0, n, n);
    const t = new T.CanvasTexture(o);
    t.minFilter = T.LinearFilter;
    return t;
  }
  const VS =
    "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  const FS = `varying vec2 vUv; uniform sampler2D uImg, uMask; uniform float uOpen, uGray, uSeed, uZoom;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
    void main(){
      float m = texture2D(uMask, vUv).r + n(vUv * 42.0 + uSeed) * 0.12 + n(vUv * 12.0 + uSeed * 1.7) * 0.10 - 0.11;
      float th = 0.5 - uOpen * 0.15;
      float a = smoothstep(th - 0.012, th + 0.012, m);
      float bord = smoothstep(th + 0.015, th + 0.075, m);
      vec3 c = texture2D(uImg, (vUv - 0.5) / uZoom + 0.5).rgb;
      c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11)) * 0.82 + 0.07), uGray);
      c = mix(vec3(0.937, 0.890, 0.796), c, bord);
      if (a < 0.01) discard;
      gl_FragColor = vec4(c, a);
    }`;
  /* Le disque solaire : ocre grainé, comme imprimé */
  function soleil() {
    const n = 512,
      c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(n * 0.42, n * 0.4, n * 0.05, n / 2, n / 2, n / 2);
    g.addColorStop(0, "#f2a23c");
    g.addColorStop(0.7, "#e08a2c");
    g.addColorStop(1, "#c96f1c");
    x.fillStyle = g;
    x.beginPath();
    x.arc(n / 2, n / 2, n / 2 - 2, 0, Math.PI * 2);
    x.fill();
    x.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = Math.random() < 0.5 ? "rgba(255,220,160,.10)" : "rgba(110,50,10,.10)";
      const r = Math.random() * 2.2;
      x.fillRect(Math.random() * n, Math.random() * n, r, r);
    }
    return new T.CanvasTexture(c);
  }

  /* ---------- Affiche « voyage du héros » : une grande bulle au centre, onze bulles en anneau, étiquettes autour ---------- */
  const TAILLES = [1, 0.93, 1.05, 0.95, 1.07, 0.91, 1.02, 0.96, 1.06, 0.93, 1],
    TOURS = [0.05, -0.07, 0.03, -0.04, 0.08, -0.05, 0.02, -0.08, 0.04, -0.03, 0.06];
  function affiche(el, doms, opt) {
    if (!gl) return null;
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    el.appendChild(r.domElement);
    r.domElement.setAttribute("aria-hidden", "true");
    const sc = new T.Scene(),
      cam = new T.PerspectiveCamera(30, 1, 1, 6000);
    const monde = new T.Group();
    sc.add(monde);
    const lay = document.createElement("div");
    lay.className = "etiq";
    el.appendChild(lay);
    const geo = new T.PlaneGeometry(1, 1);
    const bulle = (img, graine, gris) => {
      const mat = new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uImg: { value: carre(null) },
          uMask: { value: masque(graine) },
          uOpen: { value: -3 },
          uGray: { value: gris ? 1 : 0 },
          uSeed: { value: graine * 3.7 },
          uZoom: { value: 1 },
        },
      });
      charge(img).then((im) => {
        mat.uniforms.uImg.value = carre(im);
        demande();
      });
      return new T.Mesh(geo, mat);
    };
    const disque = new T.Mesh(
      new T.CircleGeometry(0.5, 96),
      new T.MeshBasicMaterial({ map: soleil(), transparent: true, depthWrite: false }),
    );
    disque.renderOrder = -2;
    monde.add(disque);
    const chemin = new T.Line(
      new T.BufferGeometry(),
      new T.LineDashedMaterial({
        color: 0xefe3cb,
        transparent: true,
        opacity: 0.22,
        dashSize: 6,
        gapSize: 9,
      }),
    );
    chemin.renderOrder = -1;
    monde.add(chemin);
    const centre = { m: bulle(opt.coeur, 97, false), hv: 0, cible: 0, del: 0, id: "__coeur" };
    monde.add(centre.m);
    const tuiles = doms.map((d, i) => {
      const t = {
        d,
        i,
        m: bulle(d.img, i + 3, d.brume),
        hv: 0,
        cible: 0,
        del: 0.25 + i * 0.07,
        id: d.id,
      };
      t.m.rotation.z = TOURS[i % TOURS.length];
      monde.add(t.m);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "et";
      b.dataset.dom = d.id;
      lay.appendChild(b);
      t.b = b;
      b.addEventListener("pointerenter", () => survole(d.id));
      b.addEventListener("pointerleave", () => survole(null));
      b.addEventListener("focus", () => survole(d.id));
      b.addEventListener("blur", () => survole(null));
      return t;
    });
    const lc = document.createElement("a");
    lc.className = "et coeur";
    lc.href = "#core";
    lay.appendChild(lc);
    centre.b = lc;
    lc.addEventListener("pointerenter", () => survole("__coeur"));
    lc.addEventListener("pointerleave", () => survole(null));
    lc.addEventListener("focus", () => survole("__coeur"));
    lc.addEventListener("blur", () => survole(null));
    const texte = (ds, coeur) => {
      ds.forEach((d) => {
        const t = tuiles.find((x) => x.id === d.id);
        if (!t) return;
        t.d = d;
        t.lw = 0;
        t.b.innerHTML = `<span><b>${d.num}.</b> ${d.n}</span> <small>${d.stat}</small>`;
        t.b.classList.toggle("brume", !!d.brume);
        t.m.material.uniforms.uGray.value = d.brume ? 1 : 0;
      });
      if (coeur) {
        lc.innerHTML = `<span>${coeur.t}</span> <small>${coeur.stat}</small>`;
      }
      demande();
    };
    let w = 1,
      h = 1,
      mob = false,
      L = null,
      vu = true,
      suspendu = false,
      prog = 0,
      px = 0,
      py = 0,
      raf = 0,
      t0 = performance.now(),
      temps = 0,
      sur = null,
      besoin = true;
    texte(doms, opt.coeurInfo);
    function placer() {
      mob = w < 760;
      const m = Math.min(w, h);
      /* la bulle visible fait environ 80 % de sa tuile */
      const St = mob ? Math.min(w * 0.25, h * 0.2) : m * 0.205,
        Sc = mob ? Math.min(w * 0.54, h * 0.46) : m * 0.49;
      /* place réservée : étiquettes du haut, étiquettes du bas + bandeau de l'affiche */
      const haut = mob ? 64 : 116,
        bas = mob ? 26 : 72;
      let rx = mob ? w / 2 - St * 0.42 - 4 : w / 2 - St * 0.42 - 120,
        ry = (h - haut - bas) / 2 - St * 0.42;
      rx = Math.max(rx, Sc * 0.4 + St * 0.3);
      rx = Math.min(rx, ry * (mob ? 1.4 : 1.3));
      L = { St, Sc, rx, ry, cy: (bas - haut) / 2 };
      const pts = [];
      tuiles.forEach((t, i) => {
        const a = -Math.PI / 2 + (i / tuiles.length) * Math.PI * 2;
        t.a = a;
        t.s = St * TAILLES[i % TAILLES.length];
        t.z = i % 2 ? 26 : 0;
      });
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * rx, -Math.sin(a) * ry, -30));
      }
      chemin.geometry.dispose();
      chemin.geometry = new T.BufferGeometry().setFromPoints(pts);
      chemin.computeLineDistances();
      disque.scale.setScalar(Sc * 0.92);
      centre.s = Sc;
      tuiles.forEach((t) => {
        t.lw = 0;
      });
    }
    const taille = () => {
      w = el.clientWidth || 1;
      h = el.clientHeight || 1;
      r.setSize(w, h, false);
      r.domElement.style.width = w + "px";
      r.domElement.style.height = h + "px";
      cam.aspect = w / h;
      cam.position.set(0, 0, h / 2 / Math.tan((15 * Math.PI) / 180));
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
      placer();
      demande();
    };
    const ro = new ResizeObserver(taille);
    ro.observe(el);
    taille();
    const io = new IntersectionObserver((e) => {
      vu = e[0].isIntersecting;
      if (vu) demande();
    });
    io.observe(el);
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const v3 = new T.Vector3();
    const ecran = (o) => {
      o.m.getWorldPosition(v3);
      v3.project(cam);
      return { x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h };
    };
    function survole(id) {
      sur = id;
      tuiles.forEach((t) => {
        t.cible = t.id === id ? 1 : 0;
        t.b.classList.toggle("on", t.id === id);
      });
      centre.cible = id === "__coeur" ? 1 : 0;
      lc.classList.toggle("on", id === "__coeur");
      el.style.cursor = id ? "pointer" : "";
      opt.survol?.(id === "__coeur" ? null : id);
      demande();
    }
    const pick = (x, y) => {
      let best = null,
        bd = 1e9;
      for (const t of tuiles) {
        const p = ecran(t),
          d = Math.hypot(p.x - x, p.y - y);
        if (d < t.s * 0.46 && d < bd) {
          bd = d;
          best = t.id;
        }
      }
      if (best) return best;
      const c = ecran(centre);
      return Math.hypot(c.x - x, c.y - y) < L.Sc * 0.44 ? "__coeur" : null;
    };
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top;
      px = (x / b.width) * 2 - 1;
      py = (y / b.height) * 2 - 1;
      if (e.target.closest(".et")) return;
      const id = pick(x, y);
      if (id !== sur) survole(id);
      demande();
    });
    el.addEventListener("pointerleave", () => {
      px = py = 0;
      survole(null);
    });
    el.addEventListener("click", (e) => {
      if (e.target.closest(".et")) return;
      const b = el.getBoundingClientRect(),
        id = pick(e.clientX - b.left, e.clientY - b.top);
      if (!id) return;
      if (id === "__coeur") {
        location.hash = "core";
        return;
      }
      const t = tuiles.find((x) => x.id === id);
      opt.choix?.(id, ecran(t), b);
    });

    function rendu(dt) {
      const rm = reduce(),
        k = 1 + prog * 0.12;
      if (!rm) temps += dt;
      monde.rotation.y += ((mob || rm ? 0 : px * 0.14) - monde.rotation.y) * 0.07;
      monde.rotation.x += ((mob || rm ? 0 : py * 0.09) + prog * 0.35 - monde.rotation.x) * 0.07;
      monde.position.y = L.cy + prog * h * 0.06;
      disque.position.set(Math.sin(temps * 0.15) * 6, L.Sc * 0.13 + prog * h * 0.1, -60);
      let anime = Math.abs(monde.rotation.y - (mob || rm ? 0 : px * 0.14)) > 0.001;
      const tout = [centre, ...tuiles];
      tout.forEach((o) => {
        o.hv += (o.cible - o.hv) * (rm ? 1 : 0.16);
        if (Math.abs(o.cible - o.hv) > 0.002) anime = true;
        const intro = rm ? 1 : ease((temps - o.del) / 1.1);
        if (intro < 1) anime = true;
        const u = o.m.material.uniforms;
        u.uOpen.value = -3 * (1 - intro) + o.hv;
        u.uZoom.value = 1 + o.hv * 0.07;
        if (o === centre) {
          o.m.scale.setScalar(o.s * (1 + o.hv * 0.03));
          o.m.position.set(0, Math.sin(temps * 0.4) * 3, -10);
        } else {
          const fl = Math.sin(temps * 0.6 + o.i) * 2.5 * (1 - o.hv);
          o.m.position.set(
            Math.cos(o.a) * L.rx * k,
            -Math.sin(o.a) * L.ry * k + fl,
            o.z + o.hv * 40,
          );
          o.m.scale.setScalar(o.s * (1 + o.hv * 0.06));
        }
      });
      r.render(sc, cam);
      /* étiquettes HTML calées sur les bulles projetées */
      tuiles.forEach((t) => {
        /* à l'écran, l'extérieur de l'anneau est (cos a, sin a) */
        const p = ecran(t),
          ca = Math.cos(t.a),
          sa = Math.sin(t.a),
          rr = t.s * 0.42;
        let x, y, cls;
        if (mob) {
          const cote = sa > 0.8 ? (ca > 0.1 ? " vd" : ca < -0.1 ? " vg" : "") : "";
          x = p.x + (cote ? (ca > 0 ? -12 : 12) : 0);
          if (!cote) {
            const d = (t.lw ||= t.b.offsetWidth) / 2 + 4;
            x = Math.max(d, Math.min(w - d, x));
          }
          y = p.y + rr * 0.62;
          cls = "m" + cote;
        } else if (Math.abs(sa) > 0.8) {
          const cote = ca > 0.1 ? " vd" : ca < -0.1 ? " vg" : "";
          x = p.x + (cote ? (ca > 0 ? -18 : 18) : 0);
          y = p.y + (sa > 0 ? 1 : -1) * (rr + 8);
          cls = (sa > 0 ? "bas" : "haut") + cote;
        } else {
          x = p.x + (ca > 0 ? 1 : -1) * (rr + 10);
          y = p.y;
          cls = ca > 0 ? "d" : "g";
        }
        if (t.cls !== cls) {
          t.b.classList.remove("haut", "bas", "g", "d", "m", "vg", "vd");
          t.b.classList.add(...cls.split(" "));
          t.cls = cls;
        }
        t.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        t.b.style.opacity = rm ? 1 : ease((temps - t.del - 0.5) / 0.6);
      });
      const c = ecran(centre);
      lc.style.transform = `translate(${c.x.toFixed(1)}px,${(c.y + L.Sc * 0.24).toFixed(1)}px)`;
      lc.style.opacity = rm ? 1 : ease((temps - 0.9) / 0.6);
      return anime;
    }
    function boucle(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      const anime = rendu(dt);
      if (vu && !suspendu && !document.hidden && (anime || !reduce() || besoin)) {
        besoin = false;
        raf = requestAnimationFrame(boucle);
      }
    }
    function demande() {
      besoin = true;
      if (!raf) {
        t0 = performance.now();
        raf = requestAnimationFrame(boucle);
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) demande();
    });
    demande();
    return {
      progres(p) {
        prog = p;
        demande();
      },
      pause(on) {
        suspendu = on;
        if (!on) demande();
      },
      rafraichir(ds, coeur) {
        texte(ds, coeur);
      },
      /* où est la bulle à l'écran : le viseur du clavier s'y accroche */
      /* géométrie de l'anneau, en pixels de la scène : la vague s'enroule autour */
      mesure() {
        return { w, h, cx: w / 2, cy: h / 2 - L.cy, rx: L.rx, ry: L.ry, st: L.St, sc: L.Sc, mob };
      },
      ou(id) {
        const o = id === "__coeur" ? centre : tuiles.find((t) => t.id === id);
        if (!o || !w) return null;
        const p = ecran(o),
          b = el.getBoundingClientRect(),
          c = o.s * (o === centre ? 0.84 : 0.86);
        return new DOMRect(b.left + p.x - c / 2, b.top + p.y - c / 2, c, c);
      },
    };
  }

  /* ---------- Gardien : le boss en 3D ----------
     Une sentinelle afro-futuriste devant le soleil ocre : casque à visière, ailettes, gravures dorées.
     Un bouclier par prérequis : acquis, il est brisé. L'horizon change la carrure, le domaine change les ailettes et les gravures. */
  function gardien(el) {
    if (!gl) return null;
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    r.outputColorSpace = T.SRGBColorSpace;
    el.appendChild(r.domElement);
    r.domElement.setAttribute("aria-hidden", "true");
    const sc = new T.Scene(),
      cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
    sc.add(new T.HemisphereLight(0x8fb0d8, 0x1a0f0a, 0.55 * Math.PI));
    const cle = new T.DirectionalLight(0xffd9a6, 1.15 * Math.PI);
    cle.position.set(-5, 6, 7);
    sc.add(cle);
    const contre = new T.DirectionalLight(0x4fb0bb, 1.1 * Math.PI);
    contre.position.set(6, 3, -5);
    sc.add(contre);
    const contre2 = new T.DirectionalLight(0xe08a2c, 0.9 * Math.PI);
    contre2.position.set(-6, 1, -5);
    sc.add(contre2);
    const feu = new T.PointLight(0xff8a2a, 1.2, 14, 1.6);
    feu.position.set(0, -2.6, 3.4);
    sc.add(feu);

    const lin = (c) => new T.Color(c).convertSRGBToLinear();
    const M = {
      pierre: new T.MeshStandardMaterial({
        color: lin("#5f78a6"),
        roughness: 0.72,
        metalness: 0.18,
        flatShading: true,
      }),
      sombre: new T.MeshStandardMaterial({
        color: lin("#24375a"),
        roughness: 0.85,
        metalness: 0.1,
        flatShading: true,
      }),
      parure: new T.MeshStandardMaterial({
        color: lin("#e08a2c"),
        roughness: 0.5,
        metalness: 0.35,
        flatShading: true,
        emissive: lin("#8d3c1f"),
        emissiveIntensity: 0.35,
      }),
      bouclier: new T.MeshStandardMaterial({
        color: lin("#7487a8"),
        roughness: 0.8,
        metalness: 0.15,
        flatShading: true,
      }),
      ligne: new T.LineBasicMaterial({ color: 0xeab04c, transparent: true, opacity: 0.38 }),
    };
    const BLANC = new T.Color(1, 1, 1),
      TEINTE = { vide: lin("#3d5276"), verrou: lin("#e3e3ea"), fait: lin("#e8b060") };
    const OR = lin("#e2a03a"),
      PIERRE = M.pierre.color.clone(),
      SOMBRE = M.sombre.color.clone();

    /* le soleil imprimé de l'affiche, derrière le masque */
    const dsoleil = new T.Mesh(
      new T.CircleGeometry(3.05, 96),
      new T.MeshBasicMaterial({
        map: (() => {
          const t = soleil();
          t.colorSpace = T.SRGBColorSpace;
          return t;
        })(),
        transparent: true,
      }),
    );
    dsoleil.position.set(0, 0.35, -3.4);
    sc.add(dsoleil);
    const anneau = new T.Mesh(
      new T.RingGeometry(3.28, 3.31, 96),
      new T.MeshBasicMaterial({ color: 0xefe3cb, transparent: true, opacity: 0.35 }),
    );
    anneau.position.copy(dsoleil.position);
    sc.add(anneau);
    const oct = (ra, ep) => {
      const s = new T.Shape();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        s[i ? "lineTo" : "moveTo"](Math.cos(a) * ra, Math.sin(a) * ra);
      }
      s.closePath();
      return new T.ExtrudeGeometry(s, {
        depth: ep,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 1,
      });
    };
    const gOct = oct(0.42, 0.1),
      gLos = (() => {
        const s = new T.Shape();
        s.moveTo(0, 0.2);
        s.lineTo(0.13, 0);
        s.lineTo(0, -0.2);
        s.lineTo(-0.13, 0);
        s.closePath();
        return new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
      })();
    const gEcl = new T.TetrahedronGeometry(0.13);

    const scene = new T.Group();
    sc.add(scene);
    let corps = null,
      tete = null,
      orbite = null,
      plaques = [],
      ecl = [],
      D = null,
      choc = 0,
      revele = 1;
    const bx = (w, h, d, m, x, y, z, rz = 0, ry = 0) => {
      const k = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      k.position.set(x, y, z);
      k.rotation.set(0, ry, rz);
      return k;
    };
    /* la créature du domaine : la même qu'au combat, debout sur le socle ; plus l'horizon est loin, plus elle est haute */
    const tex = {},
      charge = new T.TextureLoader();
    function creature(o) {
      const g = new T.Group(),
        H = { ct: 4.5, mt: 5.1, lt: 5.7 }[o.h];
      const t = (tex[o.dom] =
        tex[o.dom] || charge.load(`/coulisses/boussole/images/jeu/${o.dom}.webp`, () => demande()));
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      const m = new T.Mesh(
        new T.PlaneGeometry(H, H),
        new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.12, color: 0xffffff }),
      );
      m.position.set(0, -2.52 + H / 2, 0.1);
      g.add(m);
      g.userData.m = m;
      return g;
    }
    function base(hz) {
      const g = new T.Group(),
        k = { ct: 0, mt: 1, lt: 2 }[hz];
      [
        [2.3, 0.42],
        [3.1 + k * 0.5, 0.4],
        [4.1 + k * 0.8, 0.5],
      ].forEach(([w, h], i) => {
        g.add(bx(w, h, 1.7 + i * 0.35, i % 2 ? M.sombre : M.pierre, 0, -2.75 - i * 0.43, -0.3));
        if (i === 1)
          for (let x = -3; x <= 3; x++) {
            const l = new T.Mesh(gLos, M.parure);
            l.position.set(x * 0.44, -3.18, 0.74);
            l.scale.setScalar(0.8);
            g.add(l);
          }
      });
      if (k > 0)
        for (const c of [-1, 1]) {
          g.add(bx(0.8, 2.0 + k * 0.5, 0.9, M.pierre, c * (2.15 + k * 0.1), -2.1 + k * 0.2, -0.7));
          g.add(bx(0.96, 0.3, 1.05, M.sombre, c * (2.15 + k * 0.1), -1.0 + k * 0.45, -0.7));
          g.add(
            bx(0.3, 0.3, 0.1, M.parure, c * (2.15 + k * 0.1), -1.7 + k * 0.3, -0.2, Math.PI / 4),
          );
        }
      return g;
    }
    function vider(g) {
      g.traverse((o) => {
        if (o.geometry && ![gOct, gLos, gEcl].includes(o.geometry)) o.geometry.dispose();
      });
      g.parent && g.parent.remove(g);
    }

    function montrer(o) {
      const change = !D || D.cle !== o.cle;
      const avant = D;
      D = o;
      if (change) {
        if (corps) vider(corps);
        if (orbite) vider(orbite);
        ecl.forEach((e) => scene.remove(e.m));
        ecl = [];
        corps = new T.Group();
        tete = creature(o);
        corps.add(tete);
        corps.add(base(o.h));
        const k = { ct: 0.92, mt: 0.98, lt: 1.04 }[o.h];
        corps.scale.setScalar(k);
        scene.add(corps);
        orbite = new T.Group();
        scene.add(orbite);
        plaques = [];
        const n = Math.min(12, o.phases.length);
        for (let i = 0; i < n; i++) {
          const p = new T.Group(),
            a = (i / n) * Math.PI * 2;
          p.userData.a = a;
          const m = new T.Mesh(gOct, M.bouclier),
            l = new T.Mesh(gLos, M.parure);
          l.position.z = 0.15;
          p.add(m);
          p.add(l);
          const br = new T.LineSegments(new T.EdgesGeometry(gOct, 30), M.ligne);
          br.visible = false;
          p.add(br);
          p.userData.plein = [m, l];
          p.userData.br = br;
          orbite.add(p);
          plaques.push(p);
        }
        revele = reduce() ? 1 : 0;
      }
      plaques.forEach((p, i) => {
        const brise = o.phases[i];
        if (!change && brise && !avant.phases[i]) eclater(p);
        p.userData.plein.forEach((m) => {
          m.visible = !brise;
        });
        p.userData.br.visible = brise;
      });
      const f = o.etat === "fait";
      dsoleil.material.color.copy(lin(f ? "#7d5a50" : o.etat === "vide" ? "#66708c" : "#ffffff"));
      M.pierre.color.copy(f ? OR : PIERRE);
      M.pierre.metalness = f ? 0.5 : 0.18;
      M.pierre.roughness = f ? 0.5 : 0.72;
      M.sombre.color.copy(f ? lin("#9a5a1c") : SOMBRE);
      if (!change && f && avant.etat !== "fait") {
        for (let i = 0; i < 46; i++)
          eclat(new T.Vector3((Math.random() - 0.5) * 2.4, (Math.random() - 0.3) * 3, 1), 1.5);
        choc = 1;
      }
      demande();
    }
    function eclat(p, v = 1) {
      const m = new T.Mesh(gEcl, Math.random() < 0.5 ? M.parure : M.bouclier);
      m.position.copy(p);
      m.scale.setScalar(0.6 + Math.random() * 1.1);
      scene.add(m);
      ecl.push({
        m,
        v: new T.Vector3(
          (Math.random() - 0.5) * 5 * v,
          1.5 + Math.random() * 4 * v,
          (Math.random() - 0.1) * 4 * v,
        ),
        w: new T.Vector3(Math.random() * 9, Math.random() * 9, 0),
        t: 0,
      });
    }
    function eclater(p) {
      if (reduce()) return;
      const w = new T.Vector3();
      p.getWorldPosition(w);
      scene.worldToLocal(w);
      for (let i = 0; i < 16; i++) eclat(w);
      choc = 1;
    }

    let w = 1,
      h = 1,
      px = 0,
      py = 0,
      on = false,
      raf = 0,
      t0 = performance.now(),
      temps = 0;
    const taille = () => {
      w = el.clientWidth || 1;
      h = el.clientHeight || 1;
      r.setSize(w, h, false);
      r.domElement.style.width = w + "px";
      r.domElement.style.height = h + "px";
      cam.aspect = w / h;
      const v = 4.15 / Math.tan((15 * Math.PI) / 180);
      cam.userData.z = Math.max(v, (v * 1.02) / Math.min(1.15, w / h));
      cam.updateProjectionMatrix();
      demande();
    };
    const ro = new ResizeObserver(taille);
    ro.observe(el);
    addEventListener(
      "pointermove",
      (e) => {
        if (!on) return;
        px = (e.clientX / innerWidth) * 2 - 1;
        py = (e.clientY / innerHeight) * 2 - 1;
      },
      { passive: true },
    );
    function rendu(dt) {
      temps += dt;
      const rm = reduce();
      if (revele < 1) revele = Math.min(1, revele + dt / 0.7);
      const q = 1 - Math.pow(1 - revele, 3);
      choc *= Math.pow(0.02, dt);
      if (choc < 0.01) choc = 0;
      const sec = choc * 0.12;
      scene.position.set(
        (Math.random() - 0.5) * sec,
        -0.35 - (1 - q) * 0.8 + (Math.random() - 0.5) * sec,
        0,
      );
      const tx = rm ? 0.12 : px * 0.38 + Math.sin(temps * 0.4) * 0.05,
        ty = rm ? 0 : py * 0.12;
      if (corps) {
        corps.rotation.y += (tx - (1 - q) * 0.9 - corps.rotation.y) * (rm ? 1 : 0.08);
        if (tete && tete.parent) {
          tete.rotation.x += (ty - tete.rotation.x) * 0.08;
          tete.position.y = rm ? 0 : Math.sin(temps * 1.1) * 0.035;
        }
      }
      const pret = D && D.etat === "dispo",
        puls = 0.5 + 0.5 * Math.sin(temps * (pret ? 4 : 1.3));
      if (tete) {
        const c = tete.userData.m.material.color,
          k = 1 + choc * 0.9 + (pret ? puls * 0.1 : 0);
        c.copy(TEINTE[D.etat] || BLANC).multiplyScalar(k);
        tete.rotation.y = -(corps ? corps.rotation.y : 0) * 0.55;
      }
      feu.intensity = (pret ? 2.0 : 1.0) + puls * 0.35;
      dsoleil.scale.setScalar(0.94 + q * 0.06);
      anneau.rotation.z = temps * 0.02;
      const n = plaques.length;
      plaques.forEach((p, i) => {
        const a = p.userData.a + temps * 0.16,
          R = 2.75;
        p.position.set(
          Math.cos(a) * R,
          -0.42 - Math.sin(a) * 0.95 + (rm ? 0 : Math.sin(temps * 1.4 + i) * 0.05),
          Math.sin(a) * 1.7 + 0.35,
        );
        p.rotation.y = Math.PI / 2 - a;
        p.scale.setScalar((n > 8 ? 0.84 : 1) * q);
      });
      ecl = ecl.filter((e) => {
        e.t += dt;
        e.v.y -= 9 * dt;
        e.m.position.addScaledVector(e.v, dt);
        e.m.rotation.x += e.w.x * dt;
        e.m.rotation.y += e.w.y * dt;
        if (e.t > 1.6) {
          scene.remove(e.m);
          return false;
        }
        return true;
      });
      cam.position.set(px * 0.35, 0.15 + (D && D.h === "lt" ? -0.5 : 0), cam.userData.z || 16);
      cam.lookAt(0, -0.05, 0);
      r.render(sc, cam);
    }
    function boucle(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      rendu(dt);
      if (on && !document.hidden && !reduce()) raf = requestAnimationFrame(boucle);
    }
    function demande() {
      if (!raf && on) {
        t0 = performance.now();
        raf = requestAnimationFrame(boucle);
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) demande();
    });
    return {
      montrer,
      marche(v) {
        on = v;
        if (v) {
          taille();
          demande();
        }
      },
      frapper() {
        choc = 1;
        demande();
      },
    };
  }

  /* ---------- Braises : particules chaudes qui montent derrière l'arbre ---------- */
  function braises(el) {
    if (!gl) return null;
    const r = new T.WebGLRenderer({ antialias: false, alpha: true });
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    el.appendChild(r.domElement);
    r.domElement.setAttribute("aria-hidden", "true");
    const sc = new T.Scene(),
      cam = new T.PerspectiveCamera(55, 1, 0.1, 60);
    cam.position.z = 10;
    const tache = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,236,190,1)");
      g.addColorStop(0.25, "rgba(255,176,70,.85)");
      g.addColorStop(1, "rgba(224,138,44,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    })();
    const couche = (n, taille, zmin, zmax, op) => {
      const g = new T.BufferGeometry(),
        p = new Float32Array(n * 3),
        v = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        p[i * 3] = (Math.random() - 0.5) * 30;
        p[i * 3 + 1] = (Math.random() - 0.5) * 18;
        p[i * 3 + 2] = zmin + Math.random() * (zmax - zmin);
        v[i] = 0.25 + Math.random() * 0.8;
      }
      g.setAttribute("position", new T.BufferAttribute(p, 3));
      const pts = new T.Points(
        g,
        new T.PointsMaterial({
          size: taille,
          map: tache,
          transparent: true,
          opacity: op,
          depthWrite: false,
          blending: T.AdditiveBlending,
          sizeAttenuation: true,
        }),
      );
      pts.userData.v = v;
      sc.add(pts);
      return pts;
    };
    const fines = couche(340, 0.16, -6, 4, 0.9),
      floues = couche(46, 1.1, 2, 7, 0.35);
    let raf = 0,
      on = false,
      t0 = performance.now(),
      temps = 0;
    const taille = () => {
      const w = el.clientWidth || 1,
        h = el.clientHeight || 1;
      r.setSize(w, h, false);
      r.domElement.style.width = w + "px";
      r.domElement.style.height = h + "px";
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(taille);
    ro.observe(el);
    taille();
    const anime = (pts, dt) => {
      const p = pts.geometry.attributes.position,
        v = pts.userData.v;
      for (let i = 0; i < v.length; i++) {
        p.array[i * 3 + 1] += v[i] * dt * 0.55;
        p.array[i * 3] += Math.sin(temps * 0.6 + i) * dt * 0.08;
        if (p.array[i * 3 + 1] > 9) p.array[i * 3 + 1] = -9;
      }
      p.needsUpdate = true;
    };
    const pas = (now) => {
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      temps += dt;
      anime(fines, dt);
      anime(floues, dt * 0.6);
      r.render(sc, cam);
      if (on && !document.hidden) raf = requestAnimationFrame(pas);
    };
    return {
      start() {
        on = true;
        taille();
        if (reduce()) {
          r.render(sc, cam);
          return;
        }
        t0 = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(pas);
      },
      stop() {
        on = false;
        cancelAnimationFrame(raf);
      },
    };
  }
  /* Les sons viennent de sounds.js : un fichier par bruit */
  const son = (n, o) => SON.jouer(n, o);
  return { gl, reduce, affiche, braises, gardien, son };
})();
