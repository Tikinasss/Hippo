"use client";

import { useOptimistic, useState, useTransition } from "react";
import { BarreProgression } from "@/components/Chargement";
import { deciderAlternative } from "@/lib/actions";
import type { Alternative, Fourchette, LigneImpact, StatutDecision } from "@/lib/api/types";
import { fourchette, kg, nombre, urlExterneSure } from "@/lib/format";

// ---------- Détail du calcul d'une étape ----------

type EtapeCalcul = { id: string; ordre: number; titre: string; lignes: LigneImpact[]; total: Fourchette };

export function DetailCalcul({ etapes, initiale }: { etapes: EtapeCalcul[]; initiale: string }) {
  const [id, setId] = useState(etapes.some((e) => e.id === initiale) ? initiale : etapes[0]?.id);
  const etape = etapes.find((e) => e.id === id);
  if (!etape) return null;
  return (
    <fieldset className="group">
      <legend>Détail du calcul</legend>
      <div className="btn-row">
        <label htmlFor="etape-calcul">Étape :</label>
        <select id="etape-calcul" className="field field--compact" value={id} onChange={(e) => setId(e.target.value)}>
          {etapes.map((e) => (
            <option key={e.id} value={e.id}>
              {e.ordre}. {e.titre}
            </option>
          ))}
        </select>
      </div>
      <div className="table-wrap">
        <table className="grid grid--760">
          <thead>
            <tr>
              <th scope="col">Poste</th>
              <th scope="col" className="num">
                Quantité
              </th>
              <th scope="col">Facteur d&apos;émission</th>
              <th scope="col" className="num">
                Émissions
              </th>
              <th scope="col" className="num">
                Fourchette
              </th>
              <th scope="col">Donnée</th>
            </tr>
          </thead>
          <tbody>
            {etape.lignes.map((l) => (
              <tr key={l.cle}>
                <td>{l.libelle}</td>
                <td className="num">
                  {nombre(l.quantite)} {l.unite}
                </td>
                <td>
                  {l.facteur}
                  <span className="sub">source : {l.source}</span>
                </td>
                <td className="num">{kg(l.impact_kgco2e.central)}</td>
                <td className="num">{fourchette(l.impact_kgco2e)}</td>
                <td className={l.hypothese ? "t-warn" : "t-good"}>{l.hypothese ? "⚠ Hypothèse" : "✔ Sourcée"}</td>
              </tr>
            ))}
            <tr className="total">
              <td>Total de l&apos;étape</td>
              <td />
              <td />
              <td className="num">{kg(etape.total.central)}</td>
              <td className="num">{fourchette(etape.total)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </fieldset>
  );
}

// ---------- Alternatives proposées et décisions de l'équipe ----------

export type AlternativeVue = Alternative & { etapeLibelle: string };

const LIBELLES: Record<StatutDecision, string> = {
  aucune: "À décider",
  retenue: "Retenir",
  a_discuter: "À discuter en équipe",
};

export function TableAlternatives({
  alternatives,
  decisions,
  sansAlternative,
}: {
  alternatives: AlternativeVue[];
  decisions: Record<string, StatutDecision>;
  sansAlternative: string[];
}) {
  const [selection, setSelection] = useState<string | null>(alternatives[0]?.id ?? null);
  const [optimistes, appliquer] = useOptimistic(
    decisions,
    (etat, maj: { id: string; statut: StatutDecision }) => ({ ...etat, [maj.id]: maj.statut }),
  );
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState<{ type: "ok" | "erreur"; texte: string } | null>(null);
  const choisie = alternatives.find((a) => a.id === selection);

  function decider(a: AlternativeVue, statut: StatutDecision) {
    setMessage(null);
    demarrer(async () => {
      appliquer({ id: a.id, statut });
      const r = await deciderAlternative(a.id, statut);
      setMessage(
        r.ok
          ? { type: "ok", texte: `Décision enregistrée : « ${a.titre} » → ${LIBELLES[statut]}.` }
          : { type: "erreur", texte: r.erreur },
      );
    });
  }

  return (
    <>
      <fieldset className="group" id="alternatives">
        <legend>Alternatives proposées</legend>
        {message && (
          <p className={`alert alert--${message.type === "ok" ? "ok" : "error"}`} role={message.type === "ok" ? "status" : "alert"}>
            {message.type === "ok" ? "✔" : "⚠"} {message.texte}
          </p>
        )}
        <div className="table-wrap">
          <table className="grid grid--860 grid--cartes">
            <thead>
              <tr>
                <th scope="col">Étape</th>
                <th scope="col">Alternative proposée</th>
                <th scope="col" className="num">
                  Gain estimé
                </th>
                <th scope="col">Source</th>
                <th scope="col">Statut</th>
                <th scope="col">Décision de l&apos;équipe</th>
              </tr>
            </thead>
            <tbody>
              {alternatives.map((a) => {
                const statut = optimistes[a.id] ?? "aucune";
                return (
                  <tr key={a.id} className={a.id === selection ? "is-selected" : undefined}>
                    <td data-label="Étape">{a.etapeLibelle}</td>
                    <td data-label="Alternative">
                      <button
                        type="button"
                        className="linklike"
                        aria-pressed={a.id === selection}
                        title="Afficher le détail de l'alternative"
                        onClick={() => setSelection(a.id)}
                      >
                        {a.titre}
                      </button>
                      {a.sous_titre && <span className="sub">{a.sous_titre}</span>}
                    </td>
                    <td data-label="Gain estimé" className="num t-good t-strong">
                      −{kg(a.gain_kgco2e.central)}
                    </td>
                    <td data-label="Source">{a.sources[0]?.citation ?? "—"}</td>
                    <td data-label="Statut" className={a.statut === "validee" ? "t-good" : "t-warn"}>
                      {a.statut === "validee" ? "✔ Validée" : "⚠ À discuter"}
                    </td>
                    <td data-label="Décision" className="cell-tight">
                      <label htmlFor={`dec-${a.id}`} className="visually-hidden">
                        Décision pour « {a.titre} »
                      </label>
                      <select
                        id={`dec-${a.id}`}
                        className="field field--compact"
                        value={statut}
                        disabled={enCours}
                        onChange={(e) => decider(a, e.target.value as StatutDecision)}
                      >
                        {(Object.keys(LIBELLES) as StatutDecision[]).map((s) => (
                          <option key={s} value={s}>
                            {LIBELLES[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
              {sansAlternative.length > 0 && (
                <tr>
                  <td data-label="Étapes">{sansAlternative.map((s) => s.split(" – ")[0]).join(", ")}</td>
                  <td colSpan={5} className="t-muted">
                    Aucune alternative proposée pour : {sansAlternative.join(" ; ")}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {enCours && (
          <div role="status" aria-live="polite">
            <p className="t-small">
              Enregistrement de la décision et nouveau calcul<span className="spinner-dots" />
            </p>
            <BarreProgression compacte />
          </div>
        )}
        <p className="note">Hippo propose, l&apos;équipe soignante décide. Chaque décision est enregistrée à votre nom.</p>
      </fieldset>

      {choisie && (
        <fieldset className="group">
          <legend>Détail de l&apos;alternative sélectionnée</legend>
          <dl className="def-grid">
            <dt>Alternative</dt>
            <dd className="t-strong">
              {choisie.titre}
              {choisie.sous_titre && <span className="sub">{choisie.sous_titre}</span>}
            </dd>
            <dt>Gain estimé</dt>
            <dd>
              −{kg(choisie.gain_kgco2e.central)} kgCO₂e par patient (fourchette {fourchette(choisie.gain_kgco2e)})
            </dd>
            <dt>Niveau de preuve</dt>
            <dd>{choisie.niveau_preuve}</dd>
            <dt>Qualité et sécurité</dt>
            <dd className={choisie.securite === "equivalente" ? "t-good" : "t-warn"}>
              {choisie.securite === "equivalente" ? "✔ Équivalentes selon les sources" : "⚠ À évaluer par l'équipe"}
            </dd>
            {choisie.conditions && (
              <>
                <dt>Conditions d&apos;application</dt>
                <dd>{choisie.conditions}</dd>
              </>
            )}
            {choisie.vigilance.length > 0 && (
              <>
                <dt>Points de vigilance</dt>
                <dd>
                  <ul className="md">
                    {choisie.vigilance.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                </dd>
              </>
            )}
            {choisie.effets_indirects.length > 0 && (
              <>
                <dt>Effets indirects</dt>
                <dd>{choisie.effets_indirects.join(" ; ")}</dd>
              </>
            )}
            {choisie.indicateur && (
              <>
                <dt>Indicateur de suivi</dt>
                <dd>{choisie.indicateur}</dd>
              </>
            )}
            <dt>Sources</dt>
            <dd>
              {choisie.sources.length === 0
                ? "—"
                : choisie.sources.map((s, i) => {
                    const url = urlExterneSure(s.url);
                    return (
                      <span key={s.id}>
                        {i > 0 && " ; "}
                        {url ? (
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            {s.citation}
                          </a>
                        ) : (
                          s.citation
                        )}
                      </span>
                    );
                  })}
            </dd>
          </dl>
        </fieldset>
      )}
    </>
  );
}
