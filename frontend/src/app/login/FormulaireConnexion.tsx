"use client";

import { useActionState, useState } from "react";
import { BarreProgression } from "@/components/Chargement";
import { seConnecter, type EtatConnexion } from "./actions";

export function FormulaireConnexion({ suivant }: { suivant: string }) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(seConnecter, {});
  const [voir, setVoir] = useState(false);
  const erreur = !enCours ? etat.erreur : undefined;

  return (
    <form action={action} noValidate className="skeleton">
      <input type="hidden" name="suivant" value={suivant} />
      {erreur && (
        <p id="erreur-connexion" className="alert alert--error" role="alert">
          ⚠ {erreur}
        </p>
      )}
      <fieldset className="group" disabled={enCours}>
        <legend>Identification</legend>
        <div className="login-grid">
          <label htmlFor="identifiant">Identifiant</label>
          <input
            id="identifiant"
            name="identifiant"
            className="field"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={64}
            required
            autoFocus
            defaultValue={etat.identifiant ?? ""}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? "erreur-connexion" : undefined}
          />
          <label htmlFor="motDePasse">Mot de passe</label>
          <input
            id="motDePasse"
            name="motDePasse"
            className="field"
            type={voir ? "text" : "password"}
            autoComplete="current-password"
            maxLength={256}
            required
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? "erreur-connexion" : undefined}
          />
          <span aria-hidden="true" />
          <label className="check">
            <input type="checkbox" checked={voir} onChange={(e) => setVoir(e.target.checked)} />
            Afficher le mot de passe
          </label>
        </div>
      </fieldset>
      {enCours && (
        <div role="status" aria-live="polite" className="skeleton">
          <p className="t-small">
            Vérification de vos identifiants<span className="spinner-dots" />
          </p>
          <BarreProgression compacte />
        </div>
      )}
      <div className="actions actions--end">
        <button type="submit" className="btn btn--primary" disabled={enCours}>
          {enCours ? "Connexion…" : "Se connecter"}
        </button>
      </div>
    </form>
  );
}
