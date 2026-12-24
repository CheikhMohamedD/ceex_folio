import type { ReactNode } from "react";
import type { CoulissesIcon } from "./icon";
import { Icon } from "./icon";

export type Tag = { text: string; tone?: "dispo" | "fait" | "verrou" | "tard" | "prop" };

type ParchmentProps = {
  /** Illustration de La Boussole, sans chemin ni extension. */
  image?: string;
  title: string;
  tags?: readonly Tag[];
  /** À droite des étiquettes, sans cadre. */
  aside?: string;
  children?: ReactNode;
  /** Les boutons du pied : l'action principale d'abord. */
  actions?: ReactNode;
};

/** La fiche de papier déchiré : une image, un titre, ce qu'il faut savoir, puis quoi faire. */
export function Parchment({ image, title, tags = [], aside, children, actions }: ParchmentProps) {
  return (
    <>
      {/* La fiche défile : elle doit pouvoir recevoir le viseur du clavier. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="parch-c" role="group" aria-label={title} tabIndex={0}>
        {image ? (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- image privée, servie au propriétaire seul */}
            <img src={`/coulisses/boussole/images/hd/${image}.webp`} alt="" loading="lazy" />
          </figure>
        ) : null}
        <h3>{title}</h3>
        {tags.length > 0 || aside ? (
          <div className="sous">
            {tags.map((tag) => (
              <span key={tag.text} className={`puce ${tag.tone ?? "clair"}`}>
                {tag.text}
              </span>
            ))}
            {aside ? <span>{aside}</span> : null}
          </div>
        ) : null}
        {children}
      </div>
      {actions ? <div className="pied-p">{actions}</div> : null}
    </>
  );
}

/** Le chiffre qui compte, entre deux traits d'encre. */
export function Gain({ value, children }: { value: string; children: ReactNode }) {
  return (
    <div className="gain-l">
      <b>{value}</b>
      <span>{children}</span>
    </div>
  );
}

/** Un passage de la fiche, sous son intertitre. Rien ne s'affiche sans texte. */
export function Passage({ title, text }: { title: string; text?: string | null }) {
  if (!text) return null;
  return (
    <>
      <h4>{title}</h4>
      <p className="brut">{text}</p>
    </>
  );
}

/** Une ligne à cocher ou à ouvrir, dans une liste de la fiche. */
export function Line({ icon, children }: { icon: CoulissesIcon; children: ReactNode }) {
  return (
    <span className="ligne">
      <Icon name={icon} />
      <span>{children}</span>
    </span>
  );
}
