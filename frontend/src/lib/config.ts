/**
 * Configuration lue dans l'environnement du serveur Next.
 *
 * Aucune de ces variables n'est préfixée NEXT_PUBLIC_ : elles ne partent jamais vers le navigateur.
 * Ce module n'importe pas "server-only" car le proxy (proxy.ts) l'utilise aussi.
 */
import { z } from "zod";

const vide = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  /** Adresse de l'API FastAPI, appelée uniquement par le serveur Next (jamais par le navigateur). */
  HIPPO_API_URL: z.preprocess(vide, z.url().default("http://127.0.0.1:8000")),
  /** Jeton partagé avec l'API (en-tête X-Hippo-Token) : l'API refuse alors tout appel qui ne vient pas d'ici. */
  HIPPO_API_TOKEN: z.preprocess(vide, z.string().min(32).optional()),
  /** Clé de signature des sessions (HMAC-SHA256), 32 caractères au moins. Obligatoire en production. */
  HIPPO_SESSION_SECRET: z.preprocess(vide, z.string().min(32).optional()),
  /** Durée de vie d'une session, en heures. */
  HIPPO_SESSION_TTL_HOURS: z.preprocess(vide, z.coerce.number().int().min(1).max(24).default(8)),
  /** Fichier des comptes (identifiant, nom, équipe, empreinte du mot de passe). */
  HIPPO_USERS_FILE: z.preprocess(vide, z.string().default("config/users.json")),
  /** Adresse à qui demander un compte, proposée par « Demander un accès… » sur la page de connexion. Facultative. */
  HIPPO_CONTACT_ACCES: z.preprocess(vide, z.email().optional()),
  /** "true" quand l'application est servie en HTTPS : cookie Secure + préfixe __Host-, HSTS, upgrade-insecure-requests. */
  HIPPO_HTTPS: z.preprocess(vide, z.enum(["true", "false"]).optional()),
  /** "true" seulement derrière un relais de confiance qui écrit X-Forwarded-For (sinon l'en-tête est falsifiable). */
  HIPPO_TRUST_PROXY: z.preprocess(vide, z.enum(["true", "false"]).default("false")),
});

export type Config = z.infer<typeof schema>;

let cache: Config | null = null;

export function config(): Config {
  if (!cache) {
    const r = schema.safeParse(process.env);
    if (!r.success) {
      const champs = r.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Configuration invalide (${champs}). Voir frontend/.env.example.`);
    }
    cache = r.data;
  }
  return cache;
}

export const enProduction = () => config().NODE_ENV === "production";

/** HTTPS explicite, sinon : oui en production, non en développement. */
export const enHttps = () => {
  const v = config().HIPPO_HTTPS;
  return v ? v === "true" : enProduction();
};
