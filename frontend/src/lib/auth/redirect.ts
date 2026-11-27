/**
 * Chemin de retour après connexion (?suivant=…) : uniquement un chemin interne à l'application.
 * Refuse les URL absolues, « //hôte », les barres obliques inverses et les caractères de contrôle
 * (sinon : redirection ouverte vers un site d'hameçonnage après une connexion réussie).
 */
export function cheminInterne(valeur: unknown, defaut = "/"): string {
  if (typeof valeur !== "string" || valeur.length === 0 || valeur.length > 512) return defaut;
  if (!valeur.startsWith("/") || valeur.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(valeur)) return defaut;
  try {
    const base = "http://hippo.invalid";
    const url = new URL(valeur, base);
    if (url.origin !== base) return defaut;
    if (url.pathname === "/login") return defaut;
    return `${url.pathname}${url.search}`;
  } catch {
    return defaut;
  }
}
