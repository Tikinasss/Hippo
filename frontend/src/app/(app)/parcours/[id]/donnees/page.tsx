import type { Metadata } from "next";
import Link from "next/link";
import { exigerSession } from "@/lib/auth/dal";
import { lireParametres, lireParcours } from "@/lib/api/hippo";
import { dateHeure, nombre, pourcent } from "@/lib/format";
import { LigneParametre } from "./LigneParametre";

export const metadata: Metadata = { title: "Données locales" };

export default async function PageDonnees() {
  const session = await exigerSession();
  const [parcours, donnees] = await Promise.all([lireParcours(session), lireParametres(session)]);
  const p = `/parcours/${encodeURIComponent(parcours.id)}`;

  return (
    <div className="panel panel--solo">
      <div className="page-head">
        <h1>Paramètres : données locales du service</h1>
        <div className="page-head__meta">
          <span className="badge">{pourcent(donnees.part_hypotheses)} du total repose sur des hypothèses</span>
        </div>
      </div>
      <p className="alert alert--info">
        ⓘ Remplacez une hypothèse (distance, énergie du bloc…) par la valeur réelle du service, en indiquant son origine. Le
        calcul en tient compte aussitôt ; l&apos;historique garde la trace de chaque saisie, à votre nom.
      </p>

      <fieldset className="group">
        <legend>Paramètres du calcul ({donnees.parametres.length})</legend>
        <div className="table-wrap">
          <table className="grid grid--860">
            <thead>
              <tr>
                <th scope="col">Paramètre</th>
                <th scope="col" className="num">
                  Référence
                </th>
                <th scope="col">Statut</th>
                <th scope="col" className="num">
                  Valeur du service
                </th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {donnees.parametres.map((x) => (
                <LigneParametre key={x.id} parametre={x} />
              ))}
            </tbody>
          </table>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Historique des saisies</legend>
        {donnees.historique.length === 0 ? (
          <p className="t-muted">Aucune saisie pour l&apos;instant.</p>
        ) : (
          <div className="table-wrap">
            <table className="grid grid--760">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Paramètre</th>
                  <th scope="col" className="num">
                    Valeur
                  </th>
                  <th scope="col">Origine</th>
                  <th scope="col">Auteur</th>
                </tr>
              </thead>
              <tbody>
                {donnees.historique.map((h, i) => (
                  <tr key={`${h.parametre}-${h.date}-${i}`}>
                    <td>{dateHeure(h.date)}</td>
                    <td>{h.libelle}</td>
                    <td className="num">{h.actif === false || h.valeur === null ? "Retour à l'hypothèse" : nombre(h.valeur)}</td>
                    <td>{h.origine ?? "—"}</td>
                    <td>{h.auteur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </fieldset>

      <div className="actions">
        <Link className="btn" href={`${p}/description`}>
          « Retour au parcours
        </Link>
        <Link className="btn btn--primary" href={`${p}/analyse`}>
          Voir l&apos;analyse mise à jour »
        </Link>
      </div>
    </div>
  );
}
