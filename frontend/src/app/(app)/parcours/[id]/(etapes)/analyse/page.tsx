import type { Metadata } from "next";
import Link from "next/link";
import { BarrePart } from "@/components/Icones";
import { exigerSession } from "@/lib/auth/dal";
import { lireAlternatives, lireEtat, lireImpact, lireParcours } from "@/lib/api/hippo";
import type { StatutDecision } from "@/lib/api/types";
import { fourchette, kg, niveauImpact, pourcent } from "@/lib/format";
import { DetailCalcul, TableAlternatives, type AlternativeVue } from "./Interactif";

export const metadata: Metadata = { title: "Analyse du parcours" };

const COULEURS: Record<string, string> = { "t-bad": "#B42318", "t-warn": "#9A5B00", "t-good": "#2F6B2F" };

export default async function PageAnalyse() {
  const session = await exigerSession();
  const [parcours, etat, impact, alternatives] = await Promise.all([
    lireParcours(session),
    lireEtat(session),
    lireImpact(session),
    lireAlternatives(session),
  ]);
  const p = `/parcours/${encodeURIComponent(parcours.id)}`;
  const total = impact.avant.total.central || 1;
  const etapes = impact.avant.etapes.map((e) => ({ ...e, part: e.part_du_total ?? e.impact_kgco2e.central / total }));
  const pointsChauds = etapes.filter((e) => niveauImpact(e.part).libelle === "Fort").length;

  const titreEtape = new Map(parcours.etapes.map((e) => [e.id, `${e.ordre} – ${e.titre}`]));
  const ordreEtape = new Map(parcours.etapes.map((e) => [e.id, e.ordre]));
  const vues: AlternativeVue[] = [...alternatives]
    .sort((a, b) => (ordreEtape.get(a.etape) ?? 99) - (ordreEtape.get(b.etape) ?? 99))
    .map((a) => ({ ...a, etapeLibelle: titreEtape.get(a.etape) ?? a.etape }));
  const decisions: Record<string, StatutDecision> = Object.fromEntries(etat.decisions.map((d) => [d.alternative, d.statut]));
  const sansAlternative = parcours.etapes.filter((e) => e.alternatives.length === 0);

  return (
    <div className="panel">
      <div className="page-head">
        <h1>Analyse : {parcours.titre}</h1>
        <div className="page-head__meta">
          <span>
            Unité : <b>kgCO₂e par patient</b>
          </span>
          {impact.part_hypotheses > 0 && (
            <Link className="badge" href={`${p}/donnees`}>
              {pourcent(impact.part_hypotheses)} d&apos;hypothèses
            </Link>
          )}
        </div>
      </div>

      <fieldset className="group">
        <legend>Synthèse</legend>
        <div className="kpis">
          <div className="kpi">
            <p className="kpi__label">Empreinte totale (parcours actuel)</p>
            <p className="kpi__value">{kg(impact.avant.total.central)}</p>
          </div>
          <div className="kpi">
            <p className="kpi__label">Fourchette (bas – haut)</p>
            <p className="kpi__value">{fourchette(impact.avant.total)}</p>
          </div>
          <div className="kpi">
            <p className="kpi__label">Points chauds</p>
            <p className={`kpi__value${pointsChauds ? " t-bad" : ""}`}>
              {pointsChauds} étape{pointsChauds > 1 ? "s" : ""}
            </p>
            <p className="kpi__sub">Poste principal : {impact.poste_principal.titre}</p>
          </div>
          <div className="kpi">
            <p className="kpi__label">Alternatives proposées</p>
            <p className="kpi__value">{alternatives.length}</p>
            <p className="kpi__sub">
              {etat.retenues.length} retenue{etat.retenues.length > 1 ? "s" : ""} · {etat.a_discuter.length} à discuter
            </p>
          </div>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Résultats par étape</legend>
        <div className="table-wrap">
          <table className="grid grid--860">
            <thead>
              <tr>
                <th scope="col" className="narrow">
                  N°
                </th>
                <th scope="col">Étape</th>
                <th scope="col">Pratique actuelle</th>
                <th scope="col" className="num">
                  Émissions
                </th>
                <th scope="col" className="num">
                  Fourchette
                </th>
                <th scope="col">Part</th>
                <th scope="col">Impact</th>
              </tr>
            </thead>
            <tbody>
              {etapes.map((e) => {
                const n = niveauImpact(e.part);
                const fort = n.libelle !== "Faible";
                return (
                  <tr key={e.id}>
                    <td>{e.ordre}</td>
                    <td className={fort ? "t-strong" : undefined}>
                      {e.titre}
                      <span className="sub">
                        {e.jour} · {e.acteur}
                      </span>
                    </td>
                    <td>{e.pratique_actuelle}</td>
                    <td className={`num${fort ? " t-strong" : ""}`}>{kg(e.impact_kgco2e.central)}</td>
                    <td className="num">{fourchette(e.impact_kgco2e)}</td>
                    <td>
                      <span className="share">
                        <BarrePart part={e.part} couleur={COULEURS[n.classe]} />
                        {pourcent(e.part)}
                      </span>
                    </td>
                    <td className={`${n.classe}${fort ? " t-strong" : ""}`}>■ {n.libelle}</td>
                  </tr>
                );
              })}
              <tr className="total">
                <td />
                <td>Total</td>
                <td />
                <td className="num">{kg(impact.avant.total.central)}</td>
                <td className="num">{fourchette(impact.avant.total)}</td>
                <td>100 %</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="note">
          Calcul déterministe : facteur d&apos;émission × quantité, en trois scénarios. Facteurs et sources :{" "}
          <Link href="/bibliotheque/sources">Bibliothèque › Sources</Link>.
        </p>
      </fieldset>

      <DetailCalcul
        etapes={etapes.map((e) => ({ id: e.id, ordre: e.ordre, titre: e.titre, lignes: e.lignes, total: e.impact_kgco2e }))}
        initiale={impact.poste_principal.etape}
      />

      <TableAlternatives
        alternatives={vues}
        decisions={decisions}
        sansAlternative={sansAlternative.map((e) => `${e.ordre} – ${e.titre}`)}
      />

      <div className="actions">
        <Link className="btn" href={`${p}/description`}>
          « Retour à la description
        </Link>
        <Link className="btn btn--primary" href={`${p}/comparaison`}>
          Comparer avant / après »
        </Link>
      </div>
    </div>
  );
}
