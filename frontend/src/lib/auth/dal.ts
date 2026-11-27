import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { nomCookie, verifierSession } from "./token";
import { trouverUtilisateur } from "./users";

/**
 * Couche d'accès : point de passage obligé de toute page, route ou action qui touche aux données.
 * Vérifie la signature du cookie PUIS que le compte existe toujours, est actif et rattaché à la même équipe.
 */
export type Session = { identifiant: string; nom: string; equipe: string };

export const lireSession = cache(async (): Promise<Session | null> => {
  const jeton = (await cookies()).get(nomCookie())?.value;
  if (!jeton) return null;
  const r = await verifierSession(jeton);
  if (!r) return null;
  const u = await trouverUtilisateur(r.sub);
  if (!u || !u.actif || u.equipe !== r.equipe) return null;
  return { identifiant: u.identifiant, nom: u.nom, equipe: u.equipe };
});

/** Pour les pages : renvoie la session ou redirige vers l'écran de connexion. */
export async function exigerSession(): Promise<Session> {
  const s = await lireSession();
  if (!s) redirect("/login?expire=1");
  return s;
}

export class NonAuthentifie extends Error {
  constructor() {
    super("Session absente ou expirée.");
  }
}

/** Pour les actions serveur et les routes : lève une erreur au lieu de rediriger. */
export async function sessionOuErreur(): Promise<Session> {
  const s = await lireSession();
  if (!s) throw new NonAuthentifie();
  return s;
}
