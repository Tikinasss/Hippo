import type { Metadata } from "next";
import Link from "next/link";
import { exigerSession } from "@/lib/auth/dal";
import { lireAlternatives, lireEtat, lireImpact, lireParcours } from "@/lib/api/hippo";
import { ecart, fourchette, kg, nombre, pourcent } from "@/lib/format";
import { AlternativesRetenues, BoutonImprimer } from "./Interactif";

export const metadata: Metadata = { title: "Comparaison avant / après" };

export default async function PageComparaison() {
  const session = await exigerSession();
  const [parcours, etat, impact, alternatives] = await Promise.all([
    lireParcours(session),
    lireEtat(session),
    lireImpact(session),
    lireAlternatives(session),
  ]);
  const p = `/parcours/${encodeURIComponent(parcours.id)}`;
  const titres = new Map(alternatives.map((a) => [a.id, a.titre]));
  const apres = new Map(impact.apres.etapes.map((e) => [e.id, e]));
  const avant = impact.avant.total.central || 1;
  const partApres = impact.apres.total.central / avant;
  const aucune = impact.retenues.length === 0;

  const statuts = new Map(etat.decisions.map((d) => [d.alternative, d.statut]));
  const lignes = alternatives
    .filter((a) => statuts.get(a.id) === "retenue" || statuts.get(a.id) === "a_discuter")
    .map((a) => ({
      id: a.id,
      titre: a.titre,
      gain: a.gain_kgco2e.central,
      validee: a.statut === "validee",
      statut: statuts.get(a.id) ?? "aucune",
    }));

  return (
    <div className="panel">
      <div className="page-head">
        <h1>Comparaison avant / après : {parcours.titre}</h1>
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

      {aucune && (
        <p className="alert alert--info">
          ⓘ Aucune alternative n&apos;est encore retenue : « après » est identique à « avant ».{" "}
          <Link href={`${p}/analyse#alternatives`}>Choisir des alternatives dans l&apos;analyse</Link>.
        </p>
      )}

      <div className="row-groups">
        <fieldset className="group">
          <legend>Synthèse</legend>
          <dl className="def-grid">
            <dt>Empreinte avant</dt>
            <dd className="t-strong">{kg(impact.avant.total.central)}</dd>
            <dt>Empreinte après</dt>
            <dd className="t-strong">{kg(impact.apres.total.central)}</dd>
            <dt>Réduction</dt>
            <dd className={`t-strong${aucune ? "" : " t-good"}`}>
              {ecart(-impact.evite.central)} ({aucune ? "0" : `−${nombre(impact.reduction_pct)}`} %)
            </dd>
            <dt>Fourchette après</dt>
            <dd>{fourchette(impact.apres.total)}</dd>
            <dt>Sur une année</dt>
            <dd>
              {nombre(impact.annuel.interventions)} patients : {ecart(-impact.annuel.evite_tco2e.central)} tCO₂e évitées
            </dd>
            <dt>Méthode</dt>
            <dd>Facteur d&apos;émission × quantité, trois scénarios (bas, central, haut)</dd>
          </dl>
        </fieldset>
        <fieldset className="group group--wide">
          <legend>Graphique</legend>
          <div className="compare-bars">
            <span>Avant</span>
            <svg role="img" aria-label={`Avant : ${kg(impact.avant.total.central)} kgCO₂e`} viewBox="0 0 100 18" preserveAspectRatio="none">
              <rect x="0" y="0" width="100" height="18" fill="#F0F2F5" />
              <rect x="0" y="0" width="100" height="18" fill="#7A8899" />
            </svg>
            <span className="num t-strong">{kg(impact.avant.total.central)}</span>
            <span>Après</span>
            <svg role="img" aria-label={`Après : ${kg(impact.apres.total.central)} kgCO₂e`} viewBox="0 0 100 18" preserveAspectRatio="none">
              <rect x="0" y="0" width="100" height="18" fill="#F0F2F5" stroke="#B8C2CC" strokeWidth="0.5" />
              <rect x="0" y="0" width={Math.max(0, Math.min(100, partApres * 100))} height="18" fill="#2F6B2F" />
            </svg>
            <span className="num t-strong">{kg(impact.apres.total.central)}</span>
          </div>
        </fieldset>
      </div>

      <fieldset className="group">
        <legend>Détail par étape</legend>
        <div className="table-wrap">
          <table className="grid grid--860">
            <thead>
              <tr>
                <th scope="col" className="narrow">
                  N°
                </th>
                <th scope="col">Étape</th>
                <th scope="col">Avant</th>
                <th scope="col" className="num">
                  Émissions avant
                </th>
                <th scope="col">Après</th>
                <th scope="col" className="num">
                  Émissions après
                </th>
                <th scope="col" className="num">
                  Écart
                </th>
              </tr>
            </thead>
            <tbody>
              {impact.avant.etapes.map((e) => {
                const a = apres.get(e.id);
                const delta = (a?.impact_kgco2e.central ?? e.impact_kgco2e.central) - e.impact_kgco2e.central;
                const changees = a?.alternatives_appliquees ?? [];
                return (
                  <tr key={e.id}>
                    <td>{e.ordre}</td>
                    <td>{e.titre}</td>
                    <td>{e.pratique_actuelle}</td>
                    <td className="num">{kg(e.impact_kgco2e.central)}</td>
                    <td className={changees.length ? undefined : "t-muted"}>
                      {changees.length ? changees.map((id) => titres.get(id) ?? id).join(" ; ") : "Inchangé"}
                    </td>
                    <td className="num">{kg(a?.impact_kgco2e.central ?? e.impact_kgco2e.central)}</td>
                    <td className={`num${delta < 0 ? " t-good t-strong" : ""}`}>{ecart(delta)}</td>
                  </tr>
                );
              })}
              <tr className="total">
                <td />
                <td>Total</td>
                <td />
                <td className="num">{kg(impact.avant.total.central)}</td>
                <td />
                <td className="num">{kg(impact.apres.total.central)}</td>
                <td className={`num${aucune ? "" : " t-good"}`}>{ecart(-impact.evite.central)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Alternatives retenues</legend>
        <AlternativesRetenues lignes={lignes} />
        <p className="note">Hippo propose, l&apos;équipe soignante décide. Aucune donnée de patient n&apos;est utilisée.</p>
      </fieldset>

      <div className="actions">
        <Link className="btn" href={`${p}/analyse`}>
          « Retour à l&apos;analyse
        </Link>
        <div className="btn-row">
          <BoutonImprimer />
          <a className="btn" href={`${p}/export.csv`} download>
            Exporter (Excel)
          </a>
          <a className="btn btn--primary" href={`${p}/fiche`} target="_blank" rel="noopener noreferrer">
            Exporter la fiche HAS (PDF)
          </a>
        </div>
      </div>
    </div>
  );
}
