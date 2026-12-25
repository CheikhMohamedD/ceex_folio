"use client";

import Link from "next/link";

/** La base ne répond pas : la partie est intacte, on propose de recommencer. */
export default function GameError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="ouverture">
      <h1>La Boussole</h1>
      <p>Ta partie n’a pas pu être chargée. Rien n’est perdu : vérifie ta connexion.</p>
      <div>
        <button className="btn or" type="button" onClick={reset}>
          Réessayer
        </button>
        <Link className="btn" href="/coulisses">
          Retour aux Coulisses
        </Link>
      </div>
    </main>
  );
}
