import type { Fourchette } from "@/lib/api/types";

const nf1 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf3 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });

/** 184,0 */
export const kg = (v: number) => nf1.format(v);
export const nombre = (v: number) => nf3.format(v);
/** 120,5 – 260,1 */
export const fourchette = (f: Pick<Fourchette, "bas" | "haut">) => `${kg(f.bas)} – ${kg(f.haut)}`;
/** −140,4 (signe moins typographique) */
export const ecart = (v: number) => (v === 0 ? kg(0) : `${v < 0 ? "−" : "+"}${kg(Math.abs(v))}`);
export const pourcent = (part: number) => `${Math.round(part * 100)} %`;

export const dateHeure = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }).format(
    new Date(iso),
  );

export const dateDuJour = () =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "Europe/Paris" }).format(new Date());

/** Niveau d'impact d'une étape selon sa part du total. */
export function niveauImpact(part: number): { libelle: "Fort" | "Moyen" | "Faible"; classe: string } {
  if (part >= 0.2) return { libelle: "Fort", classe: "t-bad" };
  if (part >= 0.08) return { libelle: "Moyen", classe: "t-warn" };
  return { libelle: "Faible", classe: "t-good" };
}

/** Lien externe affichable : http(s) uniquement (refuse javascript:, data:, etc. venant des données). */
export function urlExterneSure(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
