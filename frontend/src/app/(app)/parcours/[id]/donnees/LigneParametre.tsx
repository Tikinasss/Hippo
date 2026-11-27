"use client";

import { useActionState, useState, useTransition } from "react";
import { revenirHypothese, saisirValeurLocale, type Resultat } from "@/lib/actions";
import type { ParametreEquipe } from "@/lib/api/types";
import { dateHeure, nombre } from "@/lib/format";

export function LigneParametre({ parametre: x }: { parametre: ParametreEquipe }) {
  const [ouvert, setOuvert] = useState(false);
  const [etat, envoyer, envoi] = useActionState<Resultat | null, FormData>(async (avant, form) => {
    const res = await saisirValeurLocale(avant, form);
    // saisie réussie : on referme le formulaire (la page est déjà rafraîchie par l'action)
    if (res.ok) setOuvert(false);
    return res;
  }, null);
  const [retour, demarrer] = useTransition();
  const [erreurRetour, setErreurRetour] = useState<string | null>(null);
  const r = x.reference;

  const unite = x.unite === "proportion" ? "" : ` ${x.unite}`;
  const id = `p-${x.id}`;

  return (
    <>
      <tr className={ouvert ? "is-selected" : undefined}>
        <td>
          {x.libelle}
          {r.note && <span className="sub">{r.note}</span>}
        </td>
        <td className="num">
          {nombre(r.valeur)}
          {unite}
          <span className="sub">
            {nombre(r.bas)} – {nombre(r.haut)}
          </span>
        </td>
        <td className={r.statut === "hypothese" ? "t-warn" : "t-good"}>
          {r.statut === "hypothese" ? "⚠ Hypothèse" : "✔ Sourcée"}
        </td>
        <td className="num">
          {x.local && x.local.valeur !== null ? (
            <>
              <b>
                {nombre(x.local.valeur)}
                {unite}
              </b>
              <span className="sub">
                {x.local.auteur} · {dateHeure(x.local.date)}
              </span>
            </>
          ) : (
            <span className="t-muted">—</span>
          )}
        </td>
        <td>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--small"
              aria-expanded={ouvert}
              aria-controls={`${id}-form`}
              onClick={() => setOuvert((o) => !o)}
            >
              {ouvert ? "Fermer" : "Saisir"}
            </button>
            {x.local && (
              <button
                type="button"
                className="btn btn--small"
                disabled={retour}
                onClick={() =>
                  demarrer(async () => {
                    const res = await revenirHypothese(x.id);
                    setErreurRetour(res.ok ? null : res.erreur);
                  })
                }
              >
                {retour ? "…" : "Revenir à l'hypothèse"}
              </button>
            )}
          </div>
          {erreurRetour && (
            <p className="t-bad t-small" role="alert">
              {erreurRetour}
            </p>
          )}
        </td>
      </tr>
      {ouvert && (
        <tr id={`${id}-form`}>
          <td colSpan={5}>
            <form action={envoyer} className="skeleton">
              <input type="hidden" name="parametre" value={x.id} />
              {etat && !etat.ok && (
                <p className="alert alert--error" role="alert">
                  ⚠ {etat.erreur}
                </p>
              )}
              <fieldset className="group" disabled={envoi}>
                <legend>Valeur du service : {x.libelle}</legend>
                <div className="form-grid">
                  <label htmlFor={`${id}-valeur`}>Valeur{unite}</label>
                  <input id={`${id}-valeur`} name="valeur" className="field field--short" inputMode="decimal" required maxLength={20} />
                  <label htmlFor={`${id}-bas`}>Valeur basse (facultatif)</label>
                  <input id={`${id}-bas`} name="bas" className="field field--short" inputMode="decimal" maxLength={20} />
                  <label htmlFor={`${id}-haut`}>Valeur haute (facultatif)</label>
                  <input id={`${id}-haut`} name="haut" className="field field--short" inputMode="decimal" maxLength={20} />
                  <label htmlFor={`${id}-origine`}>Origine du chiffre</label>
                  <input
                    id={`${id}-origine`}
                    name="origine"
                    className="field"
                    required
                    minLength={3}
                    maxLength={500}
                    placeholder="ex. relevé des services techniques, 2026"
                  />
                </div>
              </fieldset>
              <div className="btn-row">
                <button type="submit" className="btn btn--primary" disabled={envoi}>
                  {envoi ? "Enregistrement…" : "Enregistrer la valeur"}
                </button>
                <button type="button" className="btn" onClick={() => setOuvert(false)}>
                  Annuler
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
