"use server";

/**
 * Actions serveur (mutations). Ce sont des points d'entrée publics : chacune revérifie la session,
 * valide ses entrées avec zod et n'agit que sur l'équipe du compte connecté.
 * Next refuse en plus tout appel dont l'Origin ne correspond pas à l'hôte (protection CSRF).
 */
import { refresh } from "next/cache";
import { z } from "zod";
import { NonAuthentifie, sessionOuErreur } from "@/lib/auth/dal";
import { messagePublic } from "@/lib/api/client";
import * as hippo from "@/lib/api/hippo";
import type { ReponseAssistant } from "@/lib/api/types";

export type Resultat<T = null> = { ok: true; donnees: T } | { ok: false; erreur: string };

const ID = z.string().regex(/^[a-z0-9_-]{1,80}$/i);

async function executer<T>(fn: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return { ok: true, donnees: await fn() };
  } catch (e) {
    if (e instanceof NonAuthentifie) return { ok: false, erreur: "Votre session a expiré. Reconnectez-vous." };
    if (e instanceof z.ZodError) return { ok: false, erreur: "Saisie invalide." };
    console.error("[hippo] action :", e instanceof Error ? e.message : e);
    return { ok: false, erreur: messagePublic(e) };
  }
}

export async function deciderAlternative(alternative: string, statut: string): Promise<Resultat> {
  return executer(async () => {
    const s = await sessionOuErreur();
    const a = ID.parse(alternative);
    const st = z.enum(["retenue", "a_discuter", "aucune"]).parse(statut);
    await hippo.enregistrerDecision(s, a, st);
    refresh();
    return null;
  });
}

const nombre = z.coerce.number().finite().min(-1e9).max(1e9);
const schemaValeur = z
  .object({
    parametre: ID,
    valeur: z.string().trim().min(1, "Indiquez une valeur.").pipe(z.coerce.number<string>().finite().min(-1e9).max(1e9)),
    bas: z.union([z.literal(""), nombre]).optional(),
    haut: z.union([z.literal(""), nombre]).optional(),
    origine: z.string().trim().min(3, "Indiquez l'origine du chiffre.").max(500),
  })
  .refine((v) => v.bas === undefined || v.bas === "" || v.bas <= v.valeur, "La valeur basse dépasse la valeur.")
  .refine((v) => v.haut === undefined || v.haut === "" || v.haut >= v.valeur, "La valeur haute est sous la valeur.");

export async function saisirValeurLocale(_: Resultat | null, form: FormData): Promise<Resultat> {
  const brut = {
    parametre: form.get("parametre"),
    valeur: String(form.get("valeur") ?? "").replace(",", "."),
    bas: String(form.get("bas") ?? "").replace(",", "."),
    haut: String(form.get("haut") ?? "").replace(",", "."),
    origine: form.get("origine"),
  };
  const v = schemaValeur.safeParse(brut);
  if (!v.success) return { ok: false, erreur: v.error.issues[0]?.message ?? "Saisie invalide." };
  return executer(async () => {
    const s = await sessionOuErreur();
    const { parametre, valeur, bas, haut, origine } = v.data;
    await hippo.enregistrerValeur(s, parametre, {
      valeur,
      bas: bas === "" ? undefined : bas,
      haut: haut === "" ? undefined : haut,
      origine,
    });
    refresh();
    return null;
  });
}

export async function revenirHypothese(parametre: string): Promise<Resultat> {
  return executer(async () => {
    const s = await sessionOuErreur();
    await hippo.retirerValeur(s, ID.parse(parametre));
    refresh();
    return null;
  });
}

export async function demanderAssistant(question: string, conversationId: string | null): Promise<Resultat<ReponseAssistant>> {
  return executer(async () => {
    const s = await sessionOuErreur();
    const q = z.string().trim().min(1).max(4000).parse(question);
    const c = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/).nullable().parse(conversationId);
    return hippo.poserQuestion(s, q, c);
  });
}
