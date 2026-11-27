import "server-only";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { config } from "@/lib/config";

/**
 * Comptes autorisés, lus dans un fichier JSON hors du dépôt (HIPPO_USERS_FILE, par défaut config/users.json).
 * Chaque compte est rattaché à une équipe de l'API : il ne voit et ne modifie que les données de cette équipe.
 * Le fichier est relu dès qu'il change : retirer un compte ou le passer « actif: false » coupe ses sessions.
 * Créer un compte : npm run utilisateur -- --identifiant c.morel --nom "Dr C. Morel" --equipe demo
 */
export const IDENTIFIANT = /^[a-z0-9._@-]{2,64}$/i;
export const ID_EQUIPE = /^[a-z0-9_-]{1,64}$/i;

const schemaUtilisateur = z.object({
  identifiant: z.string().regex(IDENTIFIANT),
  nom: z.string().trim().min(1).max(120),
  equipe: z.string().regex(ID_EQUIPE),
  motDePasse: z.string().startsWith("scrypt:"),
  actif: z.boolean().default(true),
});
const schemaFichier = z.object({ utilisateurs: z.array(schemaUtilisateur) });

export type Utilisateur = z.infer<typeof schemaUtilisateur>;

let memoire: { chemin: string; modifie: number; comptes: Map<string, Utilisateur> } | null = null;
let alerte = "";

function signaler(message: string) {
  if (message !== alerte) {
    alerte = message;
    console.error(`[hippo] ${message}`);
  }
}

export function cheminComptes(): string {
  // turbopackIgnore : chemin lu à l'exécution ; sans cela, tout le projet (.env compris) serait copié dans le build.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), config().HIPPO_USERS_FILE);
}

async function comptes(): Promise<Map<string, Utilisateur>> {
  const chemin = cheminComptes();
  let modifie: number;
  try {
    modifie = (await stat(chemin)).mtimeMs;
  } catch {
    signaler(`fichier des comptes introuvable : ${chemin}. Personne ne peut se connecter (voir README).`);
    return new Map();
  }
  if (memoire && memoire.chemin === chemin && memoire.modifie === modifie) return memoire.comptes;
  try {
    const brut = JSON.parse(await readFile(chemin, "utf8")) as unknown;
    const r = schemaFichier.safeParse(brut);
    if (!r.success) {
      signaler(`fichier des comptes invalide (${chemin}) : ${r.error.issues[0]?.message ?? "format"}`);
      return new Map();
    }
    const carte = new Map(r.data.utilisateurs.map((u) => [u.identifiant.toLowerCase(), u]));
    memoire = { chemin, modifie, comptes: carte };
    alerte = "";
    return carte;
  } catch {
    signaler(`fichier des comptes illisible : ${chemin}`);
    return new Map();
  }
}

export async function trouverUtilisateur(identifiant: string): Promise<Utilisateur | null> {
  if (!IDENTIFIANT.test(identifiant)) return null;
  return (await comptes()).get(identifiant.toLowerCase()) ?? null;
}

export async function aucunCompte(): Promise<boolean> {
  return (await comptes()).size === 0;
}
