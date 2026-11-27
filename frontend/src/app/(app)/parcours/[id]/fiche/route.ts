import { messagePublic } from "@/lib/api/client";
import { lireFicheHtml } from "@/lib/api/hippo";
import { controlerAcces, ENTETES_PRIVES } from "@/lib/routes";
import { POLITIQUE_FICHE } from "@/lib/security/csp";

/**
 * Fiche action HAS (HTML imprimable produit par l'API), pour les décisions de l'équipe connectée.
 * Servie dans un document isolé (CSP sandbox, origine opaque) : même si un texte saisi par une équipe
 * contenait du HTML, il ne pourrait ni lire la session ni appeler l'application.
 */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const acces = await controlerAcces(id);
    if ("refus" in acces) return acces.refus;
    const html = await lireFicheHtml(acces.session);
    return new Response(html, {
      headers: {
        ...ENTETES_PRIVES,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": POLITIQUE_FICHE,
        "Content-Disposition": 'inline; filename="fiche-action-hippo.html"',
      },
    });
  } catch (e) {
    console.error("[hippo] fiche :", e instanceof Error ? e.message : e);
    return new Response(messagePublic(e), {
      status: 502,
      headers: { ...ENTETES_PRIVES, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
