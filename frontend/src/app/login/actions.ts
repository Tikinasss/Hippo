"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { empreinteFactice, MOT_DE_PASSE_MAX, verifierMotDePasse } from "@/lib/auth/password";
import { attenteAvantEssai, noterEchec, noterSucces } from "@/lib/auth/rate-limit";
import { cheminInterne } from "@/lib/auth/redirect";
import { dureeSessionSecondes, nomCookie, optionsCookie, optionsEffacement, signerSession } from "@/lib/auth/token";
import { trouverUtilisateur } from "@/lib/auth/users";
import { config } from "@/lib/config";

/** `code` alimente la barre d'état de la fenêtre ; `erreur` est le message montré à l'utilisateur. */
export type EtatConnexion = { erreur?: string; code?: "incomplet" | "refuse" | "bloque"; identifiant?: string };

const ERREUR_GENERIQUE = "Identifiant ou mot de passe incorrect.";

const schema = z.object({
  identifiant: z.string().trim().min(1).max(64),
  motDePasse: z.string().min(1).max(MOT_DE_PASSE_MAX),
  suivant: z.string().max(512).optional(),
});

function adresseClient(h: Headers): string {
  if (config().HIPPO_TRUST_PROXY === "true") {
    const premiere = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (premiere && premiere.length <= 64) return premiere;
  }
  return "direct";
}

function journal(evenement: string, details: Record<string, string>) {
  // Journal d'audit : jamais de mot de passe ni de jeton.
  console.info(JSON.stringify({ evt: evenement, date: new Date().toISOString(), ...details }));
}

export async function seConnecter(_: EtatConnexion, form: FormData): Promise<EtatConnexion> {
  const r = schema.safeParse({
    identifiant: form.get("identifiant"),
    motDePasse: form.get("motDePasse"),
    suivant: form.get("suivant") ?? undefined,
  });
  if (!r.success) {
    const identifiant = typeof form.get("identifiant") === "string" ? String(form.get("identifiant")).slice(0, 64) : "";
    return { erreur: "Saisissez votre identifiant et votre mot de passe.", code: "incomplet", identifiant };
  }
  const { identifiant, motDePasse, suivant } = r.data;
  const ip = adresseClient(await headers());

  const attente = attenteAvantEssai(identifiant, ip);
  if (attente > 0) {
    journal("auth.connexion.bloquee", { identifiant, ip });
    return { erreur: `Trop de tentatives. Réessayez dans ${Math.ceil(attente / 60)} min.`, code: "bloque", identifiant };
  }

  const u = await trouverUtilisateur(identifiant);
  // Le mot de passe est vérifié même si le compte n'existe pas : même durée de réponse, pas d'énumération.
  const valide = await verifierMotDePasse(motDePasse, u?.motDePasse ?? (await empreinteFactice()));
  if (!u || !u.actif || !valide) {
    noterEchec(identifiant, ip);
    journal("auth.connexion.echec", { identifiant, ip });
    return { erreur: ERREUR_GENERIQUE, code: "refuse", identifiant };
  }

  noterSucces(identifiant);
  const jeton = await signerSession({ sub: u.identifiant, nom: u.nom, equipe: u.equipe });
  (await cookies()).set(nomCookie(), jeton, { ...optionsCookie(), maxAge: dureeSessionSecondes() });
  journal("auth.connexion.ok", { identifiant: u.identifiant, ip });
  redirect(cheminInterne(suivant));
}

export async function seDeconnecter(): Promise<void> {
  (await cookies()).set(nomCookie(), "", optionsEffacement());
  redirect("/login?deconnecte=1");
}
