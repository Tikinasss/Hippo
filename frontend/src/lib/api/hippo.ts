import "server-only";
import { cache } from "react";
import type { Session } from "@/lib/auth/dal";
import { apiJson, apiTexte } from "./client";
import type {
  Alternative,
  EtatEquipe,
  HistoriqueDecision,
  Impact,
  Parcours,
  ParametresEquipe,
  ReponseAssistant,
  Source,
  StatutDecision,
} from "./types";

/**
 * Données d'Hippo pour la session courante. L'équipe vient TOUJOURS de la session (jamais de l'URL ni du
 * formulaire) et l'auteur des décisions est le nom du compte connecté : impossible d'agir pour une autre équipe
 * ou de signer au nom de quelqu'un d'autre.
 */
const eq = (s: Session) => encodeURIComponent(s.equipe);

export const lireParcours = cache((s: Session) => apiJson<Parcours>("/api/parcours", { requete: { equipe: s.equipe } }));

export const lireEtat = cache((s: Session) => apiJson<EtatEquipe>(`/api/equipes/${eq(s)}/etat`));

export const lireAlternatives = cache((s: Session) =>
  apiJson<Alternative[]>("/api/alternatives", { requete: { equipe: s.equipe } }),
);

export const lireImpact = cache(async (s: Session) => {
  const etat = await lireEtat(s);
  return apiJson<Impact>("/api/impact", { methode: "POST", corps: { retenues: etat.retenues, equipe: s.equipe } });
});

export const lireParametres = (s: Session) => apiJson<ParametresEquipe>(`/api/equipes/${eq(s)}/parametres`);

export const lireHistoriqueDecisions = (s: Session) =>
  apiJson<HistoriqueDecision[]>(`/api/equipes/${eq(s)}/decisions/historique`);

export const lireSources = cache(() => apiJson<Source[]>("/api/sources"));

export async function lireFicheHtml(s: Session): Promise<string> {
  const etat = await lireEtat(s);
  return apiTexte("/api/fiche", { requete: { equipe: s.equipe, retenues: etat.retenues, discuter: etat.a_discuter } });
}

export const enregistrerDecision = (s: Session, alternative: string, statut: StatutDecision) =>
  apiJson<EtatEquipe>(`/api/equipes/${eq(s)}/decisions/${encodeURIComponent(alternative)}`, {
    methode: "PUT",
    corps: { statut, auteur: s.nom },
  });

export const enregistrerValeur = (
  s: Session,
  parametre: string,
  v: { valeur: number; bas?: number; haut?: number; origine: string },
) =>
  apiJson<ParametresEquipe>(`/api/equipes/${eq(s)}/parametres/${encodeURIComponent(parametre)}`, {
    methode: "PUT",
    corps: { ...v, auteur: s.nom },
  });

export const retirerValeur = (s: Session, parametre: string) =>
  apiJson<ParametresEquipe>(`/api/equipes/${eq(s)}/parametres/${encodeURIComponent(parametre)}`, {
    methode: "DELETE",
    requete: { auteur: s.nom },
  });

export async function poserQuestion(s: Session, question: string, conversationId: string | null) {
  const etat = await lireEtat(s);
  return apiJson<ReponseAssistant>("/api/assistant", {
    methode: "POST",
    corps: { question, conversation_id: conversationId, retenues: etat.retenues, equipe: s.equipe },
    delaiMs: 180_000,
  });
}
