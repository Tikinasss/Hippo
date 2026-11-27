import type { Metadata } from "next";
import Link from "next/link";
import { exigerSession } from "@/lib/auth/dal";
import { lireEtat, lireImpact, lireParcours } from "@/lib/api/hippo";
import { pourcent } from "@/lib/format";

export const metadata: Metadata = { title: "Description du parcours" };

export default async function PageDescription() {
  const session = await exigerSession();
  const [parcours, etat, impact] = await Promise.all([lireParcours(session), lireEtat(session), lireImpact(session)]);
  const p = `/parcours/${encodeURIComponent(parcours.id)}`;
  const statut = etat.retenues.length > 0 ? "En cours d'écoconception" : "Parcours actuel";

  return (
    <div className="panel">
      <div className="page-head">
        <h1>Fiche parcours : {parcours.titre}</h1>
        <div className="page-head__meta">
          <span>
            Statut : <b>{statut}</b>
          </span>
          {impact.part_hypotheses > 0 && (
            <Link className="badge" href={`${p}/donnees`} title="Remplacer les hypothèses par les valeurs réelles du service">
              {pourcent(impact.part_hypotheses)} d&apos;hypothèses à valider
            </Link>
          )}
        </div>
      </div>

      <fieldset className="group">
        <legend>Identification</legend>
        <div className="form-grid">
          <label htmlFor="nom">Nom du parcours</label>
          <input id="nom" className="field" type="text" readOnly value={parcours.titre} />
          <label htmlFor="etablissement">Établissement</label>
          <input id="etablissement" className="field field--short" type="text" readOnly value={etat.equipe.etablissement} />
          <label htmlFor="service">Service</label>
          <input id="service" className="field field--short" type="text" readOnly value={etat.equipe.service} />
          <label htmlFor="patients">Patients concernés</label>
          <input id="patients" className="field" type="text" readOnly value={parcours.description} />
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Périmètre du calcul</legend>
        <label htmlFor="perimetre">Ce que l&apos;empreinte prend en compte, et ce qu&apos;elle exclut :</label>
        <textarea id="perimetre" className="field" rows={3} readOnly value={parcours.perimetre} />
        <p className="note">ⓘ Ne saisissez aucune donnée de patient : Hippo travaille uniquement sur des parcours types.</p>
      </fieldset>

      <fieldset className="group">
        <legend>Étapes du parcours ({parcours.etapes.length})</legend>
        <div className="table-wrap">
          <table className="grid grid--760">
            <thead>
              <tr>
                <th scope="col" className="narrow">
                  N°
                </th>
                <th scope="col">Jour</th>
                <th scope="col">Étape</th>
                <th scope="col">Acteur</th>
                <th scope="col">Pratique actuelle</th>
                <th scope="col" className="num">
                  Alternatives
                </th>
              </tr>
            </thead>
            <tbody>
              {parcours.etapes.map((e) => (
                <tr key={e.id}>
                  <td>{e.ordre}</td>
                  <td>{e.jour}</td>
                  <td>{e.titre}</td>
                  <td>{e.acteur}</td>
                  <td>{e.pratique_actuelle}</td>
                  <td className="num">{e.alternatives.length || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="btn-row">
          <button type="button" className="btn" disabled title="Modification des étapes : bientôt disponible">
            Ajouter
          </button>
          <button type="button" className="btn" disabled title="Modification des étapes : bientôt disponible">
            Modifier
          </button>
          <button type="button" className="btn" disabled title="Modification des étapes : bientôt disponible">
            Supprimer
          </button>
          <span className="note">La modification des étapes n&apos;est pas encore proposée par le service Hippo.</span>
        </div>
      </fieldset>

      <div className="actions actions--end">
        <Link className="btn" href={`${p}/donnees`}>
          Données locales du service
        </Link>
        <Link className="btn btn--primary" href={`${p}/analyse`}>
          Analyser le parcours »
        </Link>
      </div>
    </div>
  );
}
