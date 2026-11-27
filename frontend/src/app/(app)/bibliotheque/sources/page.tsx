import type { Metadata } from "next";
import { exigerSession } from "@/lib/auth/dal";
import { lireParcours, lireSources } from "@/lib/api/hippo";
import { nombre, urlExterneSure } from "@/lib/format";

export const metadata: Metadata = { title: "Sources et références" };

export default async function PageSources() {
  const session = await exigerSession();
  const [sources, parcours] = await Promise.all([lireSources(), lireParcours(session)]);

  return (
    <div className="panel panel--solo">
      <div className="page-head">
        <h1>Bibliothèque : sources et références</h1>
        <div className="page-head__meta">
          <span>
            {sources.length} source{sources.length > 1 ? "s" : ""} · {sources.filter((s) => s.verifie).length} vérifiée
            {sources.filter((s) => s.verifie).length > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <fieldset className="group">
        <legend>Sources citées par Hippo</legend>
        <div className="table-wrap">
          <table className="grid grid--760">
            <thead>
              <tr>
                <th scope="col">Référence</th>
                <th scope="col">Citation</th>
                <th scope="col">Nature</th>
                <th scope="col">Vérification</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => {
                const url = urlExterneSure(s.url);
                return (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {s.citation}
                        </a>
                      ) : (
                        s.citation
                      )}
                      {s.note && <span className="sub">{s.note}</span>}
                    </td>
                    <td>{s.type}</td>
                    <td className={s.verifie ? "t-good" : "t-warn"}>{s.verifie ? "✔ Vérifiée" : "⚠ À vérifier"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>Hypothèses et paramètres du calcul</legend>
        <div className="table-wrap">
          <table className="grid grid--760">
            <thead>
              <tr>
                <th scope="col">Paramètre</th>
                <th scope="col" className="num">
                  Valeur
                </th>
                <th scope="col" className="num">
                  Fourchette
                </th>
                <th scope="col">Statut</th>
              </tr>
            </thead>
            <tbody>
              {parcours.parametres.map((x) => (
                <tr key={x.id}>
                  <td>
                    {x.libelle}
                    {x.note && <span className="sub">{x.note}</span>}
                  </td>
                  <td className="num">
                    {nombre(x.valeur)} {x.unite === "proportion" ? "" : x.unite}
                  </td>
                  <td className="num">
                    {nombre(x.bas)} – {nombre(x.haut)}
                  </td>
                  <td className={x.statut === "hypothese" ? "t-warn" : "t-good"}>
                    {x.statut === "hypothese" ? "⚠ Hypothèse" : x.statut === "local" ? "✔ Valeur du service" : "✔ Sourcée"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </fieldset>
    </div>
  );
}
