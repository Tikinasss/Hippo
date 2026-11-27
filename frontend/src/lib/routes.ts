import "server-only";
import { lireSession, type Session } from "@/lib/auth/dal";
import { lireParcours } from "@/lib/api/hippo";

/** En-têtes communs des routes de téléchargement : jamais mis en cache, type de contenu imposé. */
export const ENTETES_PRIVES = {
  "Cache-Control": "no-store, private",
  "X-Content-Type-Options": "nosniff",
} as const;

/** Session + vérification que le parcours demandé est celui de l'équipe ; sinon une réponse d'erreur. */
export async function controlerAcces(id: string): Promise<{ session: Session } | { refus: Response }> {
  const session = await lireSession();
  if (!session) return { refus: new Response("Session absente ou expirée.", { status: 401, headers: ENTETES_PRIVES }) };
  const parcours = await lireParcours(session);
  if (id !== parcours.id && id !== encodeURIComponent(parcours.id)) {
    return { refus: new Response("Parcours introuvable.", { status: 404, headers: ENTETES_PRIVES }) };
  }
  return { session };
}
