/** Le balisage du jeu, posé tel quel dans la page : le moteur l’anime, React n’y touche plus. */
export const GAME_MARKUP = /* HTML */ `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <pattern id="motif" width="120" height="120" patternUnits="userSpaceOnUse">
        <rect width="120" height="120" fill="#e08a2c" />
        <path d="M0 0h60v60H0z" fill="#14223a" />
        <path d="M0 60A60 60 0 0 1 60 0v60z" fill="#e08a2c" />
        <path d="M14 60A46 46 0 0 1 60 14" fill="none" stroke="#14223a" stroke-width="7" />
        <path d="M60 60h60L60 120z" fill="#8d3c1f" />
        <path d="M75 60h45L75 105z" fill="#e08a2c" />
        <path d="M0 120V60l60 60z" fill="#1f5d64" />
        <path d="M0 76l44 44H0z" fill="#efe3cb" opacity=".9" />
        <path d="M60 0h60v60z" fill="#14223a" />
        <path d="M84 0h36v36z" fill="#eab04c" />
      </pattern>
    </defs>
  </svg>

  <div class="mer" id="mer" aria-hidden="true">
    <canvas id="mer1"></canvas><canvas id="mer2"></canvas>
  </div>
  <div id="ambiance" aria-hidden="true"></div>
  <header class="menu">
    <a class="marque" href="#carte">LA BOUSSOLE<sup>®</sup></a>
    <nav class="menu-nav" aria-label="Pages">
      <div class="vues" id="vues">
        <a href="#carte" data-vue="carte"
          ><kbd aria-hidden="true">1</kbd><i class="ti ti-map-2" aria-hidden="true"></i>Carte</a
        ><a href="#boss" data-vue="boss"
          ><kbd aria-hidden="true">2</kbd><i class="ti ti-swords" aria-hidden="true"></i>Boss<b
            id="n-boss"
            hidden
          ></b></a
        ><a href="#journal" data-vue="journal"
          ><kbd aria-hidden="true">3</kbd><i class="ti ti-book-2" aria-hidden="true"></i>Journal<b
            id="n-dispo"
            hidden
          ></b></a
        ><a href="#core" data-vue="core"
          ><kbd aria-hidden="true">4</kbd><i class="ti ti-user-star" aria-hidden="true"></i>Cheikh
          Core</a
        ><i class="trait" id="trait" aria-hidden="true"></i>
      </div>
    </nav>
    <div class="menu-d2">
      <button
        class="son"
        type="button"
        id="carnets-b"
        title="Carnets et sauvegarde (touche 5)"
        aria-label="Carnets et sauvegarde"
      >
        <i class="ti ti-notebook" aria-hidden="true"></i></button
      ><button class="son" type="button" id="son" aria-pressed="false" aria-label="Sons du jeu">
        <i class="ti ti-volume-off" aria-hidden="true"></i></button
      ><a class="rang" id="rang" href="#core" aria-live="polite"></a>
    </div>
  </header>

  <main id="vue-carte" class="monde" tabindex="-1">
    <div class="etat-db" id="etat-db" hidden></div>
    <div class="vfond" id="vfond" aria-hidden="true"></div>
    <div class="volets" id="volets">
      <div class="piste-v" id="piste-v">
        <section class="volet affiche" id="v-racines" aria-labelledby="t-affiche">
          <canvas class="vague" id="vague" aria-hidden="true"></canvas
          ><canvas class="vague" id="flux" aria-hidden="true"></canvas>
          <div class="titre">
            <div class="ligne1">
              <span>JEU DE VIE</span><i aria-hidden="true"></i><span>DAKAR 2026</span>
            </div>
            <h1 id="t-affiche">
              <span class="l"><span>Le futur</span></span
              ><span class="l"><span>a des</span></span
              ><span class="l"><span class="ocre">racines</span></span>
            </h1>
            <p id="accroche">
              Chaque trace de la vague est une quête. Acquiers-en une et elle s’allume en or.
            </p>
            <div class="suivie" id="suivie" aria-live="polite"></div>
            <div class="actes">
              <button class="pil ocre" type="button" id="go-dispo">
                <i class="ti ti-bolt" aria-hidden="true"></i
                ><span id="go-dispo-t">Quêtes disponibles</span></button
              ><a class="pil fil" href="#boss"
                ><i class="ti ti-building-castle" aria-hidden="true"></i>Les boss</a
              >
            </div>
          </div>
          <div class="scene" id="scene">
            <span class="coin c1" aria-hidden="true"></span
            ><span class="coin c2" aria-hidden="true"></span
            ><span class="coin c3" aria-hidden="true"></span
            ><span class="coin c4" aria-hidden="true"></span
            ><span class="lecture l1" aria-hidden="true">14°43′ N · 17°28′ O</span
            ><span class="lecture l2" id="sync" aria-hidden="true"></span>
            <div class="fcible" id="fcible" aria-hidden="true"></div>
            <div class="radar" id="radar" aria-hidden="true"></div>
            <div class="eqr" id="verrou" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            <div class="cap" id="cap" aria-hidden="true">
              <div class="cap-piste" id="cap-piste"></div>
              <i class="cap-index"></i><span class="cap-lu" id="cap-lu">N · 0°</span>
            </div>
            <div class="repli" id="repli">
              <span
                ><img
                  src="/coulisses/boussole/images/hd/core.webp"
                  alt="Le héros sur un sommet, une boussole dans le ciel"
              /></span>
            </div>
          </div>
          <button
            class="bande"
            type="button"
            data-volet="1"
            tabindex="-1"
            aria-label="Volet suivant : Identité"
          >
            <i class="ti ti-chevron-right" aria-hidden="true"></i>
          </button>
        </section>
        <section class="volet loin" id="v-identite" aria-label="Identité : tes onze domaines" inert>
          <div class="paquet" id="domaines" role="group" aria-label="Choisir un domaine"></div>
          <aside class="flanc g" id="fl-g" aria-hidden="true"></aside>
          <aside class="flanc d" id="fl-d" aria-hidden="true"></aside>
          <div class="puces" id="puces"></div>
        </section>
        <section
          class="volet loin"
          id="v-possibles"
          aria-label="Possibles : quoi faire maintenant"
          inert
        >
          <div class="poss">
            <section class="pan lire" id="v-lire" aria-labelledby="t-lire">
              <h2 id="t-lire">Lire un arbre</h2>
              <div class="lire-c">
                <ul>
                  <li>
                    <span class="mq boss"><i class="ti ti-crown" aria-hidden="true"></i></span>
                    <div><b>Boss</b>Un grand objectif à 3 mois, 1 an ou 3 ans</div>
                  </li>
                  <li>
                    <span class="mq"><i class="ti ti-lock" aria-hidden="true"></i></span>
                    <div><b>Verrouillée</b>Un prérequis manque encore</div>
                  </li>
                  <li>
                    <span class="mq dispo"><i class="ti ti-bolt" aria-hidden="true"></i></span>
                    <div><b>Disponible</b>Tu peux la faire maintenant</div>
                  </li>
                  <li>
                    <span class="mq fait"><i class="ti ti-check" aria-hidden="true"></i></span>
                    <div><b>Acquise</b>Ses XP comptent dans ton niveau</div>
                  </li>
                </ul>
              </div>
              <p>Un arbre se lit de bas en haut : chaque quête acquise ouvre celle du dessus.</p>
            </section>
            <section class="bx b-faire sur-papier def" id="v-faire"></section>
            <section class="pan route" id="v-boss"></section>
            <section class="pan nv" id="v-niv" aria-label="Barre de niveau"></section>
          </div>
        </section>
      </div>
    </div>
    <header class="hudc pan" id="hudc" aria-label="Où tu en es" inert></header>
    <div class="veille" id="alertes" aria-label="Échéances et élan"></div>
    <nav class="rail" id="rail" aria-label="Volets de la carte">
      <button type="button" data-volet="0" aria-current="true">
        Racines<small>La carte</small></button
      ><button type="button" data-volet="1" aria-current="false">
        Identité<small>Tes domaines</small></button
      ><button type="button" data-volet="2" aria-current="false">
        Possibles<small>Maintenant</small></button
      ><i class="rail-p" aria-hidden="true"></i>
    </nav>
    <div class="equil" id="equil" aria-label="Équilibre entre vie et construction"></div>
  </main>

  <section id="vue-boss" class="ecran bs" hidden tabindex="-1" aria-labelledby="t-boss">
    <div class="bs-fond" id="bs-fond" aria-hidden="true"></div>
    <div class="bs-3d" id="bs-3d"></div>
    <canvas class="bs-mer" id="bs-mer" aria-hidden="true"></canvas>
    <svg class="bs-fils" id="bs-fils" aria-hidden="true"></svg>
    <div class="bs-img" id="bs-img"></div>
    <header class="bs-vie" id="bs-vie" aria-live="polite"></header>
    <div class="bs-hz" id="bs-hz" role="group" aria-label="Horizon"></div>
    <section class="bs-g pan" id="bs-g" aria-label="Boucliers du boss"></section>
    <section class="bs-d pan" id="bs-d" aria-label="Récompense et actions"></section>
    <div class="rost" id="rost" role="group" aria-label="Choisir un boss"></div>
  </section>

  <section id="vue-journal" class="ecran jr" hidden tabindex="-1" aria-labelledby="t-journal">
    <div class="jr-haut">
      <h2 id="t-journal">Journal</h2>
      <div class="onglets" id="filtre" role="group" aria-label="État des quêtes"></div>
      <div class="jr-outils">
        <label class="quete-q"
          ><i class="ti ti-search" aria-hidden="true"></i
          ><input
            id="cherche"
            type="search"
            placeholder="Chercher une quête"
            aria-label="Chercher une quête"
            autocomplete="off" /></label
        ><button class="btn or" type="button" id="nouvelle">
          <i class="ti ti-plus" aria-hidden="true"></i>Quête
        </button>
      </div>
    </div>
    <nav class="chap pan" id="chap" aria-label="Chapitres"></nav>
    <div class="jr-liste" id="liste-journal"></div>
    <aside class="parch sur-papier" id="parch" aria-label="Quête choisie"></aside>
  </section>

  <section id="vue-core" class="ecran pc" hidden tabindex="-1" aria-labelledby="t-core">
    <div class="pc-g" id="pc-g"></div>
    <div class="pc-c"><div class="roue" id="roue"></div></div>
    <section class="pc-d pan" id="pc-d" aria-label="Exploits"></section>
  </section>

  <div class="ac" id="arbre" hidden role="dialog" aria-modal="true" aria-labelledby="ac-titre">
    <div class="ac-fond" id="ac-fond" aria-hidden="true"></div>
    <div class="braises" id="braises"></div>
    <div class="ac-haut">
      <button class="ac-btn" type="button" id="fermer" aria-label="Échap Retour à la page">
        <i class="ti ti-arrow-left mob" aria-hidden="true"></i><kbd>Échap</kbd> <span>Retour</span>
      </button>
      <nav class="ac-onglets" id="ac-onglets" aria-label="Domaines"></nav>
      <button class="ac-btn" type="button" id="prec" aria-label="Domaine précédent">
        <i class="ti ti-chevron-left" aria-hidden="true"></i>
      </button>
      <button class="ac-btn" type="button" id="suiv" aria-label="Domaine suivant">
        <i class="ti ti-chevron-right" aria-hidden="true"></i>
      </button>
    </div>
    <h2
      id="ac-titre"
      style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"
    ></h2>
    <div class="ac-embleme" id="embleme"></div>
    <div class="ac-plateau" id="plateau">
      <div class="ac-monde" id="monde">
        <svg id="liens" aria-hidden="true"></svg>
        <div id="noeuds"></div>
      </div>
      <div class="bandes-m" id="bandes-m" aria-hidden="true"></div>
    </div>
    <aside class="ac-fiche" id="fiche" aria-live="polite"></aside>
    <div class="ac-bas" id="ac-bas"></div>
    <div class="ac-coin">
      <button class="ac-btn" type="button" id="ajout-q" aria-label="Quête : en ajouter une">
        <i class="ti ti-plus" aria-hidden="true"></i><span>Quête</span>
      </button>
    </div>
    <div class="ac-zoom">
      <button type="button" id="z-fond" aria-pressed="true" aria-label="Image de fond">
        <i class="ti ti-photo" aria-hidden="true"></i></button
      ><button type="button" id="z-moins" aria-label="Dézoomer">−</button
      ><button type="button" id="z-centre">Cadrer</button
      ><button type="button" id="z-plus" aria-label="Zoomer">+</button>
    </div>
  </div>

  <dialog id="dlg-quete" class="panneau" aria-labelledby="dq-titre">
    <form id="form-quete" method="dialog">
      <header class="hud-tete">
        <span class="hud-emb"
          ><svg viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="30"
              fill="none"
              stroke="#eab04c"
              stroke-opacity=".7"
              stroke-width="1.2"
              stroke-dasharray="2 3"
            />
            <circle cx="32" cy="32" r="26.5" fill="none" stroke="#93a1b8" stroke-opacity=".45" />
            <path d="M32 0v5M32 59v5M0 32h5M59 32h5" stroke="#eab04c" stroke-width="1.4" /></svg
          ><img id="f-emb" src="/coulisses/boussole/images/maison.webp" alt=""
        /></span>
        <div class="hud-tt">
          <p id="dq-sur">Maison · quête rapide</p>
          <h3 id="dq-titre">Nouvelle quête</h3>
        </div>
        <button class="hud-x" type="button" id="f-x" aria-label="Échap : fermer sans enregistrer">
          <kbd aria-hidden="true">Échap</kbd>
        </button>
      </header>
      <div class="hud-corps">
        <div class="col-g">
          <label class="hc"
            ><span>Titre</span
            ><input
              id="f-t"
              required
              maxlength="140"
              autocomplete="off"
              placeholder="Ex. Changer l’ampoule"
          /></label>
          <div class="duo">
            <div class="hc">
              <span id="lg-k">Type</span>
              <div class="seg" role="radiogroup" aria-labelledby="lg-k">
                <label
                  ><input type="radio" name="f-k" value="q" /><span
                    ><i class="ti ti-bolt" aria-hidden="true"></i>Quête</span
                  ></label
                ><label
                  ><input type="radio" name="f-k" value="b" /><span
                    ><i class="ti ti-building-castle" aria-hidden="true"></i>Boss</span
                  ></label
                >
              </div>
            </div>
            <label class="hc"
              ><span>Domaine</span
              ><span class="menu-d"
                ><select id="f-d"></select
                ><i class="ti ti-chevron-down" aria-hidden="true"></i></span
            ></label>
          </div>
          <div class="hc" id="l-s">
            <span id="lg-s">Taille</span>
            <div class="cartes" role="radiogroup" aria-labelledby="lg-s">
              <label
                ><input type="radio" name="f-s" value="r" /><span class="carte"
                  ><i class="pastille ti ti-bolt" aria-hidden="true"></i><b>Rapide</b
                  ><small>moins de 2 h</small><em>+20 XP</em></span
                ></label
              ><label
                ><input type="radio" name="f-s" value="c" /><span class="carte"
                  ><i class="pastille ti ti-hammer" aria-hidden="true"></i><b>Chantier</b
                  ><small>environ 1 jour</small><em>+60 XP</em></span
                ></label
              ><label
                ><input type="radio" name="f-s" value="p" /><span class="carte"
                  ><i class="pastille ti ti-stack-2" aria-hidden="true"></i><b>Projet</b
                  ><small>des semaines</small><em>+150 XP</em></span
                ></label
              >
            </div>
          </div>
          <div class="hc" id="l-h" hidden>
            <span id="lg-h">Horizon</span>
            <div class="cartes" role="radiogroup" aria-labelledby="lg-h">
              <label
                ><input type="radio" name="f-h" value="ct" /><span class="carte"
                  ><i class="pastille oct ti ti-flag-3" aria-hidden="true"></i><b>Court terme</b
                  ><small>3 mois</small><em>+300 XP</em></span
                ></label
              ><label
                ><input type="radio" name="f-h" value="mt" /><span class="carte"
                  ><i class="pastille oct ti ti-building-castle" aria-hidden="true"></i
                  ><b>Moyen terme</b><small>1 an</small><em>+800 XP</em></span
                ></label
              ><label
                ><input type="radio" name="f-h" value="lt" /><span class="carte"
                  ><i class="pastille oct ti ti-crown" aria-hidden="true"></i><b>Long terme</b
                  ><small>3 ans et +</small><em>+2 000 XP</em></span
                ></label
              >
            </div>
          </div>
          <div class="duo">
            <label class="hc"
              ><span>XP</span
              ><span class="suff"
                ><input
                  id="f-xp"
                  type="number"
                  min="0"
                  max="10000"
                  step="10"
                  inputmode="numeric"
                /><b>XP</b></span
              ></label
            ><label class="hc"><span>Échéance</span><input id="f-quand" type="date" /></label>
          </div>
          <label class="interr" id="l-prop" hidden
            ><input id="f-prop" type="checkbox" role="switch" /><span
              class="piste"
              aria-hidden="true"
            ></span
            ><span>Encore une proposition<small>à valider plus tard</small></span></label
          >
        </div>
        <div class="col-d">
          <button class="pre-ouvrir" type="button" id="pre-ouvrir" aria-controls="pre-zone">
            <span><b>Prérequis</b><small id="pre-resume">aucun</small></span
            ><i class="ti ti-chevron-right" aria-hidden="true"></i>
          </button>
          <div class="hc pre-zone" id="pre-zone">
            <div class="hc-l">
              <label for="f-pre-q">Prérequis</label><b id="f-pre-n">aucun</b
              ><button class="pre-ok" type="button" id="pre-ok">Terminé</button>
            </div>
            <span class="rech"
              ><i class="ti ti-search" aria-hidden="true"></i
              ><input
                id="f-pre-q"
                type="search"
                placeholder="Filtrer les quêtes"
                autocomplete="off"
            /></span>
            <div class="pre-liste" id="f-pre"></div>
          </div>
          <label class="hc"
            ><span>Note</span
            ><textarea
              id="f-note"
              rows="3"
              maxlength="600"
              placeholder="Contexte, lien, détail utile"
            ></textarea>
          </label>
          <p class="erreur" id="f-err" role="alert"></p>
        </div>
      </div>
      <footer class="f-actes">
        <button class="acquerir" type="submit"><kbd>↵</kbd>Enregistrer</button
        ><button class="fant" type="button" id="f-annule">Annuler</button
        ><span class="droite" id="f-suppr-zone"></span>
      </footer>
    </form>
  </dialog>
  <dialog id="dlg-profil" class="panneau" aria-labelledby="dp-titre">
    <form id="form-profil" method="dialog">
      <header class="hud-tete">
        <span class="hud-emb"
          ><svg viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="30"
              fill="none"
              stroke="#eab04c"
              stroke-opacity=".7"
              stroke-width="1.2"
              stroke-dasharray="2 3"
            />
            <circle cx="32" cy="32" r="26.5" fill="none" stroke="#93a1b8" stroke-opacity=".45" />
            <path d="M32 0v5M32 59v5M0 32h5M59 32h5" stroke="#eab04c" stroke-width="1.4" /></svg
          ><img src="/coulisses/boussole/images/core.webp" alt=""
        /></span>
        <div class="hud-tt">
          <p>Fiche du personnage</p>
          <h3 id="dp-titre">Cheikh Core</h3>
        </div>
        <button class="hud-x" type="button" id="p-x" aria-label="Échap : fermer sans enregistrer">
          <kbd aria-hidden="true">Échap</kbd>
        </button>
      </header>
      <div class="hud-corps">
        <div class="trio">
          <label class="hc large"
            ><span>Nom</span><input id="p-nom" maxlength="120" autocomplete="off" /></label
          ><label class="hc"
            ><span>Chemin de vie</span
            ><input id="p-chemin" maxlength="60" autocomplete="off" /></label
          ><label class="hc"><span>Naissance</span><input id="p-naissance" type="date" /></label
          ><label class="hc"
            ><span>Heure</span><input id="p-heure" maxlength="60" autocomplete="off" /></label
          ><label class="hc"
            ><span>Lieu</span><input id="p-lieu" maxlength="60" autocomplete="off" /></label
          ><label class="hc"
            ><span>Soleil</span><input id="p-soleil" maxlength="60" autocomplete="off" /></label
          ><label class="hc"
            ><span>Ascendant</span><input id="p-asc" maxlength="60" autocomplete="off" /></label
          ><label class="hc"
            ><span>Lune</span
            ><input
              id="p-lune"
              maxlength="60"
              autocomplete="off"
              placeholder="Signe, maison" /></label
          ><label class="hc"
            ><span>Mercure</span
            ><input
              id="p-mercure"
              maxlength="60"
              autocomplete="off"
              placeholder="Signe, maison" /></label
          ><label class="hc"
            ><span>Vénus</span
            ><input
              id="p-venus"
              maxlength="60"
              autocomplete="off"
              placeholder="Signe, maison" /></label
          ><label class="hc"
            ><span>Mars</span
            ><input id="p-mars" maxlength="60" autocomplete="off" placeholder="Signe, maison"
          /></label>
        </div>
        <label class="hc"><span>Note</span><textarea id="p-note" maxlength="600"></textarea></label>
        <p class="erreur" id="p-err" role="alert"></p>
      </div>
      <footer class="f-actes">
        <button class="acquerir" type="submit"><kbd>↵</kbd>Enregistrer</button
        ><button class="fant" type="button" id="p-annule">Annuler</button>
      </footer>
    </form>
  </dialog>
  <dialog id="dlg-aide" class="panneau aide" aria-labelledby="da-titre">
    <form method="dialog">
      <header class="hud-tete">
        <div class="hud-tt">
          <p>Commandes</p>
          <h3 id="da-titre">Jouer au clavier</h3>
        </div>
        <button class="hud-x" type="submit" id="a-x" aria-label="Échap : fermer">
          <kbd aria-hidden="true">Échap</kbd>
        </button>
      </header>
      <div class="aide-c" tabindex="0" role="group" aria-labelledby="da-titre">
        <section class="aide-m">
          <div class="croix" aria-hidden="true">
            <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>
          </div>
          <h4>Se déplacer</h4>
          <p>
            Le viseur va à l’élément le plus proche dans la direction choisie. Il suit la page, et
            passe d’un panneau à l’autre quand tu arrives au bord.
          </p>
          <ul>
            <li>
              <span class="kk"><kbd>Entrée</kbd></span
              >Ouvrir ou choisir
            </li>
            <li>
              <span class="kk"><kbd>Échap</kbd></span
              >Revenir
            </li>
            <li>
              <span class="kk"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd></span
              >Changer de page
            </li>
            <li>
              <span class="kk"><kbd>Maj</kbd><kbd>←</kbd><kbd>→</kbd></span
              >Volet, page ou domaine voisin
            </li>
          </ul>
        </section>
        <section>
          <h4>Sur la quête visée</h4>
          <ul>
            <li>
              <span class="kk"><kbd>A</kbd></span
              >Acquérir, vaincre, rouvrir
            </li>
            <li>
              <span class="kk"><kbd>S</kbd></span
              >Suivre sur la carte
            </li>
            <li>
              <span class="kk"><kbd>M</kbd></span
              >Modifier
            </li>
            <li>
              <span class="kk"><kbd>V</kbd></span
              >Valider une proposition
            </li>
            <li>
              <span class="kk"><kbd>Z</kbd></span
              >Annuler la dernière action
            </li>
          </ul>
          <h4>Partout</h4>
          <ul>
            <li>
              <span class="kk"><kbd>N</kbd></span
              >Nouvelle quête
            </li>
            <li>
              <span class="kk"><kbd>/</kbd></span
              >Chercher
            </li>
            <li>
              <span class="kk"><kbd>?</kbd></span
              >Cette aide
            </li>
          </ul>
        </section>
        <section>
          <h4>Dans un arbre</h4>
          <ul>
            <li>
              <span class="kk"><kbd>+</kbd><kbd>−</kbd></span
              >Zoomer
            </li>
            <li>
              <span class="kk"><kbd>C</kbd></span
              >Cadrer tout l’arbre
            </li>
            <li>
              <span class="kk"><kbd>F</kbd></span
              >Image de fond
            </li>
          </ul>
          <h4>Dans un formulaire</h4>
          <ul>
            <li>
              <span class="kk"><kbd>↑</kbd><kbd>↓</kbd></span
              >Champ précédent, suivant
            </li>
            <li>
              <span class="kk"><kbd>←</kbd><kbd>→</kbd></span
              >Changer le choix
            </li>
            <li>
              <span class="kk"><kbd>Espace</kbd></span
              >Cocher
            </li>
            <li>
              <span class="kk"
                ><kbd><span id="k-cmd">Ctrl</span></kbd
                ><kbd>Entrée</kbd></span
              >Enregistrer
            </li>
          </ul>
        </section>
      </div>
    </form>
  </dialog>
  <dialog id="dlg-gestes" class="panneau gst" aria-labelledby="g-titre">
    <form method="dialog">
      <header class="hud-tete">
        <div class="hud-tt">
          <p>Réglages</p>
          <h3 id="g-titre">Tes gestes</h3>
        </div>
        <button class="hud-x" type="submit" id="g-x" aria-label="Échap : fermer">
          <kbd aria-hidden="true">Échap</kbd>
        </button>
      </header>
      <div class="gst-c">
        <h4>Sensibilité</h4>
        <div class="g-sens" id="g-sens">
          <button type="button" data-sens="douce"><b>Douce</b>Il faut un geste ample</button
          ><button type="button" data-sens="normale"><b>Normale</b>Un geste franc</button
          ><button type="button" data-sens="vive"><b>Vive</b>Un effleurement suffit</button>
        </div>
        <div class="essai" id="essai" aria-hidden="true">
          <i class="ga"></i><i class="dr"></i
          ><span id="jeton"><i class="ti ti-hand-move"></i></span>
        </div>
        <p class="essai-l" id="essai-l" aria-live="polite">
          Essaie : glisse le jeton comme tu tournerais une page.
        </p>
        <label class="g-opt"
          ><input type="checkbox" id="g-pages" /><span
            ><b>Glisser d’une page à l’autre</b>Après Possibles viennent les boss, le journal, puis
            Cheikh Core</span
          ></label
        >
        <label class="g-opt"
          ><input type="checkbox" id="g-vibre" /><span
            ><b>Petite vibration</b>Quand le geste est gagné</span
          ></label
        >
        <h4>Ce que tu peux glisser</h4>
        <ul class="g-liste">
          <li>
            <b>De côté</b>Volet, carte de domaine, page, créature d’un boss, quête ouverte, nom du
            domaine dans un arbre
          </li>
          <li><b>Vers le bas</b>Fermer une fiche</li>
          <li>
            <b>Partout dans un arbre</b>Déplacer, même en partant d’une quête ; deux doigts pour
            zoomer
          </li>
        </ul>
      </div>
    </form>
  </dialog>
  <dialog id="dlg-carnets" class="panneau car" aria-labelledby="c-titre">
    <form method="dialog">
      <header class="hud-tete">
        <div class="hud-tt">
          <p>Coulisses</p>
          <h3 id="c-titre">Tes carnets</h3>
        </div>
        <button class="hud-x" type="submit" id="c-x" aria-label="Échap : fermer">
          <kbd aria-hidden="true">Échap</kbd>
        </button>
      </header>
      <div class="car-c">
        <nav class="car-l" aria-label="Carnets">
          <a href="/coulisses/boussole/projets"
            ><i class="ti ti-target" aria-hidden="true"></i><b>Projets</b
            ><small>Ta boîte à idées</small></a
          ><a href="/coulisses/boussole/reves"
            ><i class="ti ti-star" aria-hidden="true"></i><b>Rêves</b
            ><small>Ce que tu veux bâtir</small></a
          ><a href="/coulisses/boussole/taches"
            ><i class="ti ti-list-check" aria-hidden="true"></i><b>Tâches</b
            ><small>Ta semaine</small></a
          ><a href="/coulisses/boussole/publications"
            ><i class="ti ti-signature" aria-hidden="true"></i><b>Publications</b
            ><small>Tes textes</small></a
          ><a href="/coulisses/boussole/agenda"
            ><i class="ti ti-calendar-check" aria-hidden="true"></i><b>Agenda</b
            ><small>Ta journée type</small></a
          ><a href="/coulisses/boussole/forces"
            ><i class="ti ti-flame" aria-hidden="true"></i><b>Forces</b
            ><small>Ce qui te porte</small></a
          ><a href="/coulisses/boussole/faiblesses"
            ><i class="ti ti-eye" aria-hidden="true"></i><b>Faiblesses</b
            ><small>Ce que tu surveilles</small></a
          ><a href="/coulisses/boussole/plans"
            ><i class="ti ti-route" aria-hidden="true"></i><b>Plans</b
            ><small>30 jours à 3 ans</small></a
          >
        </nav>
        <h4>Ailleurs</h4>
        <nav class="car-l" aria-label="Autres pages">
          <a href="/coulisses"
            ><i class="ti ti-radar" aria-hidden="true"></i><b>Tableau de bord</b
            ><small>Les Coulisses</small></a
          ><a href="/coulisses/demandes"
            ><i class="ti ti-mail" aria-hidden="true"></i><b>Demandes</b
            ><small>Tes clients</small></a
          ><a href="/coulisses/cheikh-2-0"
            ><i class="ti ti-user-star" aria-hidden="true"></i><b>Cheikh 2.0</b
            ><small>Ta version à venir</small></a
          ><a href="/"
            ><i class="ti ti-building-store" aria-hidden="true"></i><b>CEEXFolio</b
            ><small>Le site public</small></a
          >
        </nav>
        <h4>Ta partie</h4>
        <div class="car-p">
          <a class="btn" href="/coulisses/boussole/partie.json" download
            ><i class="ti ti-download" aria-hidden="true"></i>Télécharger</a
          ><label class="btn car-f"
            ><i class="ti ti-upload" aria-hidden="true"></i>Restaurer<input
              type="file"
              id="c-fichier"
              accept="application/json,.json"
          /></label>
        </div>
        <div class="car-q" id="c-confirme" hidden>
          <p id="c-question"></p>
          <div>
            <button class="btn or" type="button" id="c-oui">Remplacer ma partie</button
            ><button class="btn" type="button" id="c-non">Garder l’actuelle</button>
          </div>
        </div>
        <p class="car-e" id="c-etat" role="status"></p>
      </div>
    </form>
  </dialog>
  <div class="voisin" id="voisin" aria-hidden="true"></div>
  <button class="amorce" id="amorce" type="button" data-gestes hidden>
    <i class="ti ti-hand-move" aria-hidden="true"></i>Glisse pour tourner la page
  </button>
  <div class="iris i1" id="iris1" aria-hidden="true"></div>
  <div class="iris i2" id="iris2" aria-hidden="true"></div>
  <div class="rideau" id="rideau" aria-hidden="true"></div>
  <div class="hudx" id="hudx" aria-hidden="true"></div>
  <div class="cmd" id="cmd">
    <div class="cmd-l" id="cmd-l" aria-hidden="true"></div>
    <p class="cmd-z" aria-hidden="true">Clique dans la Boussole pour jouer au clavier</p>
    <button class="cmd-b" type="button" id="aide-b" tabindex="-1"><kbd>?</kbd>Touches</button
    ><span class="sauve" id="sauve"></span>
  </div>
  <div class="cible" id="cible" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
`;
