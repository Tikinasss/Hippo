/**
 * Proxy Next (ex-middleware) : exécuté avant chaque page.
 *
 * 1. Contrôle rapide de la session (signature et expiration du cookie) : sans session, retour à l'écran
 *    de connexion. Ce n'est qu'une première barrière : chaque page, route et action revérifie la session
 *    (src/lib/auth/dal.ts), car un proxy ne doit jamais être la seule protection.
 * 2. En-têtes de sécurité calculés à chaque requête : CSP avec nonce unique, HSTS en HTTPS.
 */
import { NextResponse, type NextRequest } from "next/server";
import { nomCookie, optionsEffacement, verifierSession } from "@/lib/auth/token";
import { enHttps, enProduction } from "@/lib/config";
import { politiqueContenu } from "@/lib/security/csp";

const PAGES_PUBLIQUES = new Set(["/login"]);

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const publique = PAGES_PUBLIQUES.has(pathname);
  const jeton = request.cookies.get(nomCookie())?.value;
  const session = jeton ? await verifierSession(jeton) : null;

  if (!session && !publique) {
    // Appel d'action ou de route non GET sans session : refus net, pas de redirection.
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new NextResponse(null, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("suivant", `${pathname}${search}`);
    if (jeton) url.searchParams.set("expire", "1");
    const reponse = NextResponse.redirect(url);
    if (jeton) reponse.cookies.set(nomCookie(), "", optionsEffacement());
    return reponse;
  }

  // Déjà connecté : pas besoin de l'écran de connexion. Sauf « ?expire=1 », posé par le contrôle complet quand
  // le cookie est signé mais que le compte a été désactivé (sinon : boucle de redirections).
  if (session && publique && request.method === "GET" && !request.nextUrl.searchParams.has("expire")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const https = enHttps();
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const csp = politiqueContenu(nonce, { dev: !enProduction(), https });

  // La fiche HTML de l'API porte sa propre CSP (document isolé) : on ne la surcharge pas.
  const ficheIsolee = pathname.endsWith("/fiche");

  const entetes = new Headers(request.headers);
  entetes.set("x-nonce", nonce);
  if (!ficheIsolee) entetes.set("Content-Security-Policy", csp);

  const reponse = NextResponse.next({ request: { headers: entetes } });
  if (!ficheIsolee) reponse.headers.set("Content-Security-Policy", csp);
  if (https) reponse.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  return reponse;
}

export const config = {
  matcher: [
    {
      // Tout sauf les fichiers statiques de Next ; les préchargements de liens n'ont pas besoin de CSP
      // (les pages qu'ils chargent revérifient la session côté serveur).
      source: "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
