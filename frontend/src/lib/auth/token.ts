/**
 * Jeton de session : JWT HS256 signé côté serveur, stocké dans un cookie httpOnly.
 * Utilisé par le proxy (contrôle rapide) et par la couche d'accès aux données (contrôle complet).
 */
import { jwtVerify, SignJWT } from "jose";
import { config, enHttps, enProduction } from "@/lib/config";

export type Revendications = {
  /** identifiant de connexion */
  sub: string;
  /** nom affiché, ex. « Dr C. Morel » */
  nom: string;
  /** équipe (établissement + service) à laquelle le compte est rattaché */
  equipe: string;
};

const EMETTEUR = "hippo-frontend";
const AUDIENCE = "hippo";
const SECRET_DEV = "hippo-dev-uniquement-ne-pas-utiliser-en-production-0123456789";

let avertissementDev = false;
let cle: Uint8Array | null = null;

function cleSignature(): Uint8Array {
  if (cle) return cle;
  const secret = config().HIPPO_SESSION_SECRET;
  if (!secret) {
    if (enProduction()) {
      throw new Error("HIPPO_SESSION_SECRET manquant : obligatoire en production (32 caractères aléatoires au moins).");
    }
    if (!avertissementDev) {
      avertissementDev = true;
      console.warn("[hippo] HIPPO_SESSION_SECRET absent : clé de développement utilisée. Ne jamais déployer ainsi.");
    }
    cle = new TextEncoder().encode(SECRET_DEV);
    return cle;
  }
  cle = new TextEncoder().encode(secret);
  return cle;
}

/** Nom du cookie : le préfixe __Host- impose Secure, Path=/ et l'absence de Domain (pas de partage entre sous-domaines). */
export const nomCookie = () => (enHttps() ? "__Host-hippo_session" : "hippo_session");

export const dureeSessionSecondes = () => config().HIPPO_SESSION_TTL_HOURS * 3600;

/** Attributs du cookie : illisible en JavaScript, jamais envoyé depuis un autre site, HTTPS si disponible. */
export const optionsCookie = () =>
  ({ httpOnly: true, secure: enHttps(), sameSite: "strict", path: "/", priority: "high" }) as const;

/** Effacement : mêmes attributs que la pose (un cookie __Host- sans Secure serait ignoré par le navigateur). */
export const optionsEffacement = () => ({ ...optionsCookie(), maxAge: 0 }) as const;

export async function signerSession(r: Revendications): Promise<string> {
  return new SignJWT({ nom: r.nom, equipe: r.equipe })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(r.sub)
    .setIssuer(EMETTEUR)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setJti(crypto.randomUUID())
    .setExpirationTime(`${config().HIPPO_SESSION_TTL_HOURS}h`)
    .sign(cleSignature());
}

/** Renvoie les revendications si la signature, l'émetteur, l'audience et l'expiration sont valides ; sinon null. */
export async function verifierSession(jeton: string): Promise<Revendications | null> {
  if (!jeton || jeton.length > 4096) return null;
  try {
    const { payload } = await jwtVerify(jeton, cleSignature(), {
      issuer: EMETTEUR,
      audience: AUDIENCE,
      algorithms: ["HS256"],
      clockTolerance: 5,
    });
    const { sub, nom, equipe } = payload;
    if (typeof sub !== "string" || typeof nom !== "string" || typeof equipe !== "string") return null;
    return { sub, nom, equipe };
  } catch {
    return null;
  }
}
