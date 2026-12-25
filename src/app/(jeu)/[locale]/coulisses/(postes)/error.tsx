"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Un poste casse (base muette, réseau) : rien n'est perdu, on propose de recommencer. */
export default function PostError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="ouverture" role="alert">
      <h1>Les Coulisses</h1>
      <p>Cette page n’a pas pu être chargée. Rien n’est perdu : vérifie ta connexion.</p>
      <div>
        <button className="btn or" type="button" onClick={reset}>
          Réessayer
        </button>
        <Link className="btn" href="/coulisses/boussole">
          Ouvrir La Boussole
        </Link>
      </div>
    </div>
  );
}
