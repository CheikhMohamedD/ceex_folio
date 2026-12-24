import type { ReactNode } from "react";
import { Sea } from "./sea";

type DoorProps = { eyebrow: string; title: string; text: string; children: ReactNode };

/** Une page à une seule décision (entrer, réessayer) : le panneau du jeu, au-dessus de la mer. */
export function Door({ eyebrow, title, text, children }: DoorProps) {
  return (
    <>
      <Sea page="core" />
      <main className="porte" id="contenu">
        <section className="pan">
          <p className="mono">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{text}</p>
          <div className="actes">{children}</div>
        </section>
      </main>
      <div className="hudx" data-vue="core" aria-hidden="true">
        <b className="hx a" />
        <b className="hx b" />
        <b className="hx c" />
        <b className="hx d" />
      </div>
    </>
  );
}
