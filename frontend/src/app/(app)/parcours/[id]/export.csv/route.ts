import { messagePublic } from "@/lib/api/client";
import { lireAlternatives, lireImpact } from "@/lib/api/hippo";
import { controlerAcces, ENTETES_PRIVES } from "@/lib/routes";

/** Cellule de texte sûre pour un tableur : neutralise les formules (=, +, -, @…) et échappe les guillemets. */
function texte(v: string): string {
  const neutre = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${neutre.replace(/"/g, '""')}"`;
}
const nombre = (v: number) => v.toFixed(2).replace(".", ",");

/** Export « Excel » (CSV ; séparateur point-virgule, virgule décimale, BOM UTF-8) de la comparaison avant / après. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const acces = await controlerAcces(id);
    if ("refus" in acces) return acces.refus;
    const [impact, alternatives] = await Promise.all([lireImpact(acces.session), lireAlternatives(acces.session)]);
    const titres = new Map(alternatives.map((a) => [a.id, a.titre]));
    const apres = new Map(impact.apres.etapes.map((e) => [e.id, e]));

    const lignes = [
      ["N°", "Étape", "Pratique actuelle", "Avant (kgCO2e)", "Avant bas", "Avant haut", "Après", "Après (kgCO2e)", "Écart (kgCO2e)"].map(texte),
      ...impact.avant.etapes.map((e) => {
        const a = apres.get(e.id) ?? e;
        const changees = a.alternatives_appliquees.map((x) => titres.get(x) ?? x).join(" ; ") || "Inchangé";
        return [
          String(e.ordre),
          texte(e.titre),
          texte(e.pratique_actuelle),
          nombre(e.impact_kgco2e.central),
          nombre(e.impact_kgco2e.bas),
          nombre(e.impact_kgco2e.haut),
          texte(changees),
          nombre(a.impact_kgco2e.central),
          nombre(a.impact_kgco2e.central - e.impact_kgco2e.central),
        ];
      }),
      [
        "",
        texte("Total"),
        "",
        nombre(impact.avant.total.central),
        nombre(impact.avant.total.bas),
        nombre(impact.avant.total.haut),
        "",
        nombre(impact.apres.total.central),
        nombre(-impact.evite.central),
      ],
    ];
    const csv = `﻿${lignes.map((l) => l.join(";")).join("\r\n")}\r\n`;
    return new Response(csv, {
      headers: {
        ...ENTETES_PRIVES,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hippo-comparaison.csv"',
      },
    });
  } catch (e) {
    console.error("[hippo] export :", e instanceof Error ? e.message : e);
    return new Response(messagePublic(e), {
      status: 502,
      headers: { ...ENTETES_PRIVES, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
