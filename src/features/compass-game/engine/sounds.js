/* Les sons du jeu (les mêmes que le site public) : un fichier par bruit dans public/son/, à remplacer un par un si besoin (même nom, même rôle).
   Chaque appel choisit une variante et la joue à une hauteur un peu différente : deux coups ne sonnent jamais pareil. */
export const SON = (() => {
  const VAR = {
    coup: ["coup-1", "coup-2", "coup-3"],
    combo: ["coup-1", "coup-2", "coup-3"],
    lourd: ["lourd-1", "lourd-2"],
    elan: ["elan-1", "elan-2"],
    mal: ["mal-1", "mal-2"],
  };
  const VIFS = ["choix", "page", "ouvre", "ferme", "acquis", "valide"];
  const TOUS = [
    ...VIFS,
    "niveau",
    "boss",
    "question",
    "elan-1",
    "elan-2",
    "coup-1",
    "coup-2",
    "coup-3",
    "lourd-1",
    "lourd-2",
    "charge",
    "sort",
    "ko",
    "parade",
    "touche",
    "menace",
    "mal-1",
    "mal-2",
  ];
  let ac = null,
    sortie = null,
    muet = true;
  const F = {},
    B = {},
    der = {};
  /* le fichier est téléchargé tôt, décodé au premier geste (avant, le navigateur refuse le son) */
  const prendre = (n) =>
    (F[n] ||= fetch(`/son/${n}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null));
  async function decoder(n) {
    const d = await prendre(n);
    if (!d || !ac || B[n]) return;
    try {
      const b = await ac.decodeAudioData(d.slice(0)),
        c = b.getChannelData(0);
      let i = 0;
      while (i < c.length && Math.abs(c[i]) < 0.004) i++;
      B[n] = { b, o: Math.max(0, i / b.sampleRate - 0.002) };
    } catch {}
  }
  function reveil() {
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext;
      if (!K) return;
      ac = new K({ latencyHint: "interactive" });
      const c = ac.createDynamicsCompressor();
      c.threshold.value = -9;
      c.ratio.value = 5;
      c.attack.value = 0.003;
      c.release.value = 0.16;
      sortie = ac.createGain();
      sortie.gain.value = muet ? 0 : 0.85;
      sortie.connect(c).connect(ac.destination);
      TOUS.forEach(decoder);
    }
    if (ac.state === "suspended") ac.resume();
  }
  function jouer(n, o = {}) {
    if (muet || !ac) return;
    const L = VAR[n];
    if (L) {
      let i = (Math.random() * L.length) | 0;
      if (L[i] === der[n]) i = (i + 1) % L.length;
      der[n] = n = L[i];
    }
    const s = B[n];
    if (!s) return;
    const x = ac.createBufferSource(),
      g = ac.createGain();
    x.buffer = s.b;
    x.playbackRate.value = (o.h || 1) * (1 + (Math.random() - 0.5) * (o.fixe ? 0 : 0.07));
    g.gain.value = o.v ?? 1;
    let q = g;
    if (o.x && ac.createStereoPanner) {
      q = ac.createStereoPanner();
      q.pan.value = o.x;
      g.connect(q);
    }
    x.connect(g);
    q.connect(sortie);
    x.start(ac.currentTime + (o.t || 0), s.o);
  }
  const couper = (m) => {
    muet = m;
    if (sortie) sortie.gain.setTargetAtTime(m ? 0 : 0.85, ac.currentTime, 0.02);
  };
  /* au doigt on attend la fin du geste : c'est elle qui autorise le son, et le glissement n'est pas ralenti */
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch") reveil();
    },
    { capture: true, passive: true },
  );
  ["keydown", "touchend", "click"].forEach((e) =>
    addEventListener(e, reveil, { capture: true, passive: true }),
  );
  document.addEventListener("visibilitychange", () => {
    if (ac) document.hidden ? ac.suspend() : ac.resume();
  });
  return {
    jouer,
    couper,
    reveil,
    prendre,
    VIFS,
    TOUS,
    get muet() {
      return muet;
    },
    get pret() {
      return !!ac && Object.keys(B).length;
    },
  };
})();
