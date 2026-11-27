import "server-only";
import { config } from "@/lib/config";

/**
 * Appels à l'API FastAPI, exclusivement depuis le serveur Next (pages, routes, actions).
 * Le navigateur ne connaît ni l'adresse de l'API ni son jeton : il ne parle qu'à Next, qui vérifie la session.
 */
export class ErreurApi extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ErreurApi";
  }
}

type Options = {
  methode?: "GET" | "POST" | "PUT" | "DELETE";
  corps?: unknown;
  requete?: Record<string, string | string[] | undefined>;
  delaiMs?: number;
  accepte?: "json" | "html";
};

function construireUrl(chemin: string, requete?: Options["requete"]): URL {
  if (!chemin.startsWith("/api/") || chemin.includes("..")) throw new Error(`chemin d'API refusé : ${chemin}`);
  const url = new URL(chemin, config().HIPPO_API_URL);
  for (const [cle, valeur] of Object.entries(requete ?? {})) {
    if (valeur === undefined) continue;
    for (const v of Array.isArray(valeur) ? valeur : [valeur]) url.searchParams.append(cle, v);
  }
  return url;
}

async function appeler(chemin: string, o: Options): Promise<Response> {
  const entetes: Record<string, string> = { Accept: o.accepte === "html" ? "text/html" : "application/json" };
  if (o.corps !== undefined) entetes["Content-Type"] = "application/json";
  const jeton = config().HIPPO_API_TOKEN;
  if (jeton) entetes["X-Hippo-Token"] = jeton;

  let r: Response;
  try {
    r = await fetch(construireUrl(chemin, o.requete), {
      method: o.methode ?? "GET",
      headers: entetes,
      body: o.corps === undefined ? undefined : JSON.stringify(o.corps),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(o.delaiMs ?? 15_000),
    });
  } catch (e) {
    const delai = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new ErreurApi(delai ? 504 : 503, delai ? "L'API Hippo ne répond pas à temps." : "API Hippo injoignable.");
  }
  if (!r.ok) {
    let message = `Erreur ${r.status} de l'API`;
    try {
      const corps = (await r.json()) as { detail?: unknown };
      if (typeof corps.detail === "string") message = corps.detail.slice(0, 500);
      else if (Array.isArray(corps.detail)) message = "Saisie incomplète ou invalide.";
    } catch {
      /* corps non JSON */
    }
    throw new ErreurApi(r.status, message);
  }
  return r;
}

export async function apiJson<T>(chemin: string, o: Options = {}): Promise<T> {
  return (await (await appeler(chemin, o)).json()) as T;
}

export async function apiTexte(chemin: string, o: Options = {}): Promise<string> {
  return (await appeler(chemin, { ...o, accepte: "html" })).text();
}

/** Message montrable à l'utilisateur, sans détail technique interne. */
export function messagePublic(e: unknown): string {
  if (e instanceof ErreurApi) {
    if (e.status === 409 || e.status === 404 || e.status === 422 || e.status === 429) return e.message;
    if (e.status === 504) return "Le service met trop de temps à répondre. Réessayez.";
    if (e.status === 401 || e.status === 403) return "Accès refusé par l'API.";
    if (e.status >= 500 && e.status < 600 && e.message && !e.message.startsWith("Erreur")) return e.message;
    return "Le service Hippo est momentanément indisponible.";
  }
  return "Une erreur inattendue est survenue.";
}
