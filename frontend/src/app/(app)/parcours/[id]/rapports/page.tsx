import type { Metadata } from "next";
import Link from "next/link";
import { exigerSession } from "@/lib/auth/dal";
import { lireEtat, lireHistoriqueDecisions, lireParcours } from "@/lib/api/hippo";
import type { StatutDecision } from "@/lib/api/types";
import { dateHeure } from "@/lib/format";

export const metadata: Metadata = { title: "Rapports" };

const LIBELLES: Record<StatutDecision, { texte: string; classe: string }> = {
  retenue: { texte: "✔ Retenue", classe: "t-good" },
  a_discuter: { texte: "⚠ À discuter", classe: "t-warn" },
  aucune: { texte: "Retirée", classe: "t-muted" },
};

export default async function PageRapports() {
  const session = await exigerSession();
  const [parcours, etat, historique] = await Promise.all([
    lireParcours(session),
    lireEtat(session),
    lireHistoriqueDecisions(session),
  ]);
  const p = `/parcours/${encodeURIComponent(parcours.id)}`;

  return (
    <div className="panel panel--solo">
      <div className="page-head">
        <h1>Rapports : {parcours.titre}</h1>
      </div>

      <fieldset className="group">
        <legend>Fiche action HAS</legend>
        <p>
          Fiche imprimable reprenant les {etat.retenues.length} alternative{etat.retenues.length > 1 ? "s" : ""} retenue
          {etat.retenues.length > 1 ? "s" : ""} et les {etat.a_discuter.length} à discuter, avec les indicateurs de suivi et
          les sources. Utilisez « Enregistrer en PDF » dans la fiche.
        </p>
        <div className="btn-row">
          <a className="btn btn--primary" href={`${p}/fiche`} target="_blank" rel="noopener noreferrer">
            Ouvrir la fiche action (PDF)
          </a>
          <a className="btn" href={`${p}/export.csv`} download>
            Exporter la comparaison (Excel)
          </a>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Historique des décisions de l&apos;équipe</legend>
        {historique.length === 0 ? (
          <p className="t-muted">
            Aucune décision pour l&apos;instant. <Link href={`${p}/analyse#alternatives`}>Décider dans l&apos;analyse</Link>.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="grid grid--760">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Alternative</th>
                  <th scope="col">Décision</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Commentaire</th>
                </tr>
              </thead>
              <tbody>
                {historique.map((h, i) => (
                  <tr key={`${h.alternative}-${h.date}-${i}`}>
                    <td>{dateHeure(h.date)}</td>
                    <td>{h.titre}</td>
                    <td className={LIBELLES[h.statut]?.classe}>{LIBELLES[h.statut]?.texte ?? h.statut}</td>
                    <td>{h.auteur}</td>
                    <td>{h.commentaire ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </fieldset>
    </div>
  );
}
