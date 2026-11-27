import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Empreintes de mots de passe : scrypt (Node), sel aléatoire de 16 octets, comparaison à temps constant.
 * Format : scrypt:N:r:p:sel:empreinte (base64url, sans « $ » pour ne pas gêner les fichiers .env).
 * Le même format est produit par scripts/creer-utilisateur.mjs.
 */
const N = 32768;
const R = 8;
const P = 1;
const LONGUEUR = 32;
const MEMOIRE_MAX = 128 * 1024 * 1024;
export const MOT_DE_PASSE_MAX = 256;

function deriver(mdp: string, sel: Buffer, longueur: number, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((ok, ko) => scrypt(mdp.normalize("NFKC"), sel, longueur, opts, (e, cle) => (e ? ko(e) : ok(cle))));
}

export async function hacherMotDePasse(mdp: string): Promise<string> {
  const sel = randomBytes(16);
  const cle = await deriver(mdp, sel, LONGUEUR, { N, r: R, p: P, maxmem: MEMOIRE_MAX });
  return ["scrypt", N, R, P, sel.toString("base64url"), cle.toString("base64url")].join(":");
}

export async function verifierMotDePasse(mdp: string, empreinte: string): Promise<boolean> {
  if (mdp.length === 0 || mdp.length > MOT_DE_PASSE_MAX) return false;
  const parts = empreinte.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [n, r, p] = parts.slice(1, 4).map(Number);
  // bornes : une empreinte trafiquée ne doit pas permettre de saturer le serveur
  if (!Number.isInteger(n) || n < 16384 || n > 1048576 || (n & (n - 1)) !== 0) return false;
  if (!Number.isInteger(r) || r < 1 || r > 16 || !Number.isInteger(p) || p < 1 || p > 4) return false;
  const sel = Buffer.from(parts[4], "base64url");
  const attendu = Buffer.from(parts[5], "base64url");
  if (sel.length < 16 || attendu.length < 16 || attendu.length > 64) return false;
  try {
    const calcule = await deriver(mdp, sel, attendu.length, { N: n, r, p, maxmem: MEMOIRE_MAX });
    return timingSafeEqual(calcule, attendu);
  } catch {
    return false;
  }
}

let empreinteLeurre: Promise<string> | null = null;

/** Empreinte jetable : on vérifie quand même un mot de passe si l'identifiant est inconnu (même durée de réponse). */
export function empreinteFactice(): Promise<string> {
  empreinteLeurre ??= hacherMotDePasse(randomBytes(24).toString("base64url"));
  return empreinteLeurre;
}
