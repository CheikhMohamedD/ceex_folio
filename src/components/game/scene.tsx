import type { ReactNode } from "react";
import { SceneGround } from "./scene-ground";
import { EXPLORER_POSE, still } from "./sprite";

type SceneProps = {
  /** Qui est en scène : le flou, ou Cheikh qui parle ou qui a gagné. */
  who: "fog" | "talk" | "victory";
  /** Qui parle, au-dessus de la réplique. */
  speaker: string;
  title: string;
  text: ReactNode;
  /** Ce que le visiteur peut faire ensuite. */
  children: ReactNode;
  /** Une panne s'annonce aux lecteurs d'écran dès qu'elle s'affiche. */
  alert?: boolean;
};

/**
 * Une page qui n'a qu'une chose à dire (demande reçue, adresse inconnue, panne, carnet encore
 * vide) : la scène de la rencontre, avec une réplique et des choix.
 */
export function Scene({ who, speaker, title, text, children, alert = false }: SceneProps) {
  return (
    <section className="vue scene" aria-labelledby="titre-scene">
      <div className="rc-s" aria-hidden>
        <SceneGround />
        {who === "fog" ? (
          <div className="rc-c sc-flou cap-v">
            <span className="fl vit" />
            <i />
            <i />
            <i />
          </div>
        ) : (
          <div className="rc-c">
            <i className="om" />
            <span className="ch une" style={still("explo", EXPLORER_POSE[who])} />
          </div>
        )}
      </div>
      <div className="rc-b" role={alert ? "alert" : undefined}>
        <p className="rc-n">{speaker}</p>
        <h1 id="titre-scene">{title}</h1>
        <div className="sc-t">{text}</div>
        <div className="rc-a">{children}</div>
      </div>
    </section>
  );
}
