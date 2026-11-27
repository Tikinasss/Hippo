import "server-only";

/**
 * Limitation des tentatives de connexion (fenêtre fixe, en mémoire).
 * - par identifiant : 5 échecs / 15 min (devinette de mot de passe sur un compte) ;
 * - par adresse IP  : 30 échecs / 15 min (essais sur de nombreux comptes).
 * En mémoire : valable pour une seule instance du serveur. Avec plusieurs instances, la remplacer par Redis.
 */
type Compteur = { echecs: number; finFenetre: number };

const FENETRE_MS = 15 * 60 * 1000;
const LIMITES = { identifiant: 5, ip: 30 } as const;
const TAILLE_MAX = 10_000;

const compteurs = new Map<string, Compteur>();

function nettoyer(maintenant: number) {
  if (compteurs.size < TAILLE_MAX) return;
  for (const [cle, c] of compteurs) if (c.finFenetre <= maintenant) compteurs.delete(cle);
  // si tout est encore actif, on retire les plus anciens pour borner la mémoire
  while (compteurs.size >= TAILLE_MAX) {
    const premier = compteurs.keys().next().value;
    if (premier === undefined) break;
    compteurs.delete(premier);
  }
}

function cles(identifiant: string, ip: string) {
  return [
    { cle: `u:${identifiant.toLowerCase()}`, limite: LIMITES.identifiant },
    { cle: `ip:${ip}`, limite: LIMITES.ip },
  ];
}

/** Renvoie le nombre de secondes d'attente si une limite est atteinte, sinon 0. */
export function attenteAvantEssai(identifiant: string, ip: string): number {
  const maintenant = Date.now();
  let attente = 0;
  for (const { cle, limite } of cles(identifiant, ip)) {
    const c = compteurs.get(cle);
    if (c && c.finFenetre > maintenant && c.echecs >= limite) {
      attente = Math.max(attente, Math.ceil((c.finFenetre - maintenant) / 1000));
    }
  }
  return attente;
}

export function noterEchec(identifiant: string, ip: string) {
  const maintenant = Date.now();
  nettoyer(maintenant);
  for (const { cle } of cles(identifiant, ip)) {
    const c = compteurs.get(cle);
    if (!c || c.finFenetre <= maintenant) compteurs.set(cle, { echecs: 1, finFenetre: maintenant + FENETRE_MS });
    else c.echecs += 1;
  }
}

export function noterSucces(identifiant: string) {
  compteurs.delete(`u:${identifiant.toLowerCase()}`);
}
