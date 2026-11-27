/**
 * Politique de sécurité du contenu (CSP) des pages de l'application.
 *
 * - Scripts : uniquement ceux de Next portant le nonce de la requête ('strict-dynamic').
 * - Styles : feuilles servies par l'application et blocs portant le nonce. Aucun attribut style="…"
 *   n'est utilisé dans le code (les barres sont des SVG), ce qui permet de se passer de 'unsafe-inline'
 *   en production. En développement, Next injecte ses styles à la volée : 'unsafe-inline' y est toléré.
 * - Aucune ressource externe, aucun cadre, aucun envoi de formulaire hors de l'application.
 */
export function politiqueContenu(nonce: string, opts: { dev: boolean; https: boolean }): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${opts.dev ? " 'unsafe-eval'" : ""}`,
    opts.dev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];
  if (opts.https) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/**
 * CSP de la fiche action HTML produite par l'API : document isolé (sandbox, origine opaque),
 * sans réseau, seul le bouton « Enregistrer en PDF » (onclick="window.print()") est autorisé par son empreinte.
 */
export const POLITIQUE_FICHE = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "script-src 'unsafe-hashes' 'sha256-MguIPR6qNR8D3B+eAlK+bIRTZe8t3wkOY4B/56Me9FU='",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "sandbox allow-scripts allow-modals",
].join("; ");
