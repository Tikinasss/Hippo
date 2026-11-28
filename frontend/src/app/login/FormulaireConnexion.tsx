"use client";

import { useActionState, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BarreProgression } from "@/components/Chargement";
import { seConnecter, type EtatConnexion } from "./actions";

type Props = {
  suivant: string;
  /** Durée d'une session, en heures (rappelée dans la barre d'état). */
  dureeSession: number;
  /** Adresse à qui demander un compte (HIPPO_CONTACT_ACCES). Facultative. */
  contactAcces?: string;
  /** Contenu rendu par le serveur au-dessus du formulaire : logo, messages. */
  children?: ReactNode;
  /** Mention affichée sous le formulaire. */
  note?: ReactNode;
};

const STATUT: Record<NonNullable<EtatConnexion["code"]>, string> = {
  incomplet: "Saisie incomplète",
  refuse: "Connexion refusée",
  bloque: "Accès suspendu momentanément",
};

const ids = (...valeurs: (string | false | undefined)[]) => valeurs.filter(Boolean).join(" ") || undefined;

/**
 * Corps et barre d'état de la fenêtre de connexion.
 * La barre d'état vit ici (et non dans page.tsx) pour suivre l'état du formulaire.
 */
export function FormulaireConnexion({ suivant, dureeSession, contactAcces, children, note }: Props) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(seConnecter, {});
  const [voir, setVoir] = useState(false);
  const [majVerrouillee, setMajVerrouillee] = useState(false);
  const [aideAcces, setAideAcces] = useState(false);
  const refIdentifiant = useRef<HTMLInputElement>(null);
  const refMotDePasse = useRef<HTMLInputElement>(null);
  const erreur = !enCours ? etat.erreur : undefined;
  const statut = enCours ? "Connexion en cours…" : etat.code ? STATUT[etat.code] : "Prêt";

  // Après un refus, le curseur revient dans le champ à corriger, comme dans une boîte de dialogue classique.
  useEffect(() => {
    if (!etat.erreur) return;
    (etat.identifiant ? refMotDePasse.current : refIdentifiant.current)?.focus();
  }, [etat]);

  const suivreMaj = (e: KeyboardEvent<HTMLInputElement>) => setMajVerrouillee(e.getModifierState("CapsLock"));

  return (
    <>
      <div className="window__body">
        {children}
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
                ref={refIdentifiant}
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
                ref={refMotDePasse}
                id="motDePasse"
                name="motDePasse"
                className="field"
                type={voir ? "text" : "password"}
                autoComplete="current-password"
                maxLength={256}
                required
                onKeyDown={suivreMaj}
                onKeyUp={suivreMaj}
                onBlur={() => setMajVerrouillee(false)}
                aria-invalid={erreur ? true : undefined}
                aria-describedby={ids(erreur && "erreur-connexion", majVerrouillee && "maj-verrouillee")}
              />
              {majVerrouillee && (
                <>
                  <span aria-hidden="true" />
                  <p id="maj-verrouillee" className="hint-maj">
                    Verr. Maj est activé.
                  </p>
                </>
              )}
              <span aria-hidden="true" />
              <label className="check">
                <input type="checkbox" checked={voir} onChange={(e) => setVoir(e.target.checked)} />
                Afficher le mot de passe
              </label>
            </div>
            <p className="visually-hidden" role="status">
              {majVerrouillee ? "Verr. Maj est activé." : ""}
            </p>
          </fieldset>
          {enCours && (
            <div role="status" aria-live="polite" className="skeleton">
              <p className="t-small">
                Vérification de vos identifiants<span className="spinner-dots" />
              </p>
              <BarreProgression compacte />
            </div>
          )}
          <div className="actions">
            <button
              type="button"
              className="linklike"
              aria-expanded={aideAcces}
              aria-controls="aide-acces"
              onClick={() => setAideAcces((v) => !v)}
            >
              Demander un accès…
            </button>
            <button type="submit" className="btn btn--primary" disabled={enCours}>
              {enCours ? "Connexion…" : "Se connecter"}
            </button>
          </div>
        </form>
        {aideAcces && (
          <div id="aide-acces" className="alert alert--info">
            <p>
              Les comptes Hippo sont créés par l&apos;administrateur de votre établissement. Indiquez-lui votre nom,
              votre service et l&apos;équipe à rejoindre. Même démarche en cas de mot de passe oublié.
              {contactAcces && (
                <>
                  {" "}
                  Écrire à{" "}
                  <a
                    href={`mailto:${contactAcces}?subject=${encodeURIComponent("Demande d'accès à Hippo")}&body=${encodeURIComponent("Nom :\nService :\nÉquipe à rejoindre :\n")}`}
                  >
                    {contactAcces}
                  </a>
                  .
                </>
              )}
            </p>
          </div>
        )}
        {note}
      </div>
      <div className="window__status">
        <span>{statut}</span>
        {majVerrouillee && <span className="window__status-maj">MAJ</span>}
        <span>Session limitée à {dureeSession} h</span>
      </div>
    </>
  );
}
