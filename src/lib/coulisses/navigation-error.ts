/**
 * Une redirection de Next.js (session expirée : retour à /connexion) passe par une exception
 * qui porte un `digest`. Elle doit suivre son cours ; toute autre est une coupure du réseau.
 */
export function rethrowNavigation(error: unknown): void {
  if (typeof error === "object" && error !== null && "digest" in error) throw error;
}
