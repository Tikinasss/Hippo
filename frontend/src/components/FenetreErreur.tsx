"use client";

import Link from "next/link";
import { IconeAlerte, LogoHippo } from "./Icones";

/** Boîte de dialogue d'erreur aux couleurs de l'application. N'affiche jamais le détail technique. */
export function FenetreErreur({
  titre,
  message,
  digest,
  onRetry,
}: {
  titre: string;
  message: string;
  digest?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="loading-zone">
      <div className="loading-zone__overlay">
        <div className="dialog" role="alert">
          <div className="dialog__title">
            <LogoHippo clair />
            <span>{titre}</span>
          </div>
          <div className="dialog__body">
            <div className="dialog__message">
              <IconeAlerte />
              <p>
                {message}
                {digest && <span className="sub">Référence de l&apos;incident : {digest}</span>}
              </p>
            </div>
            <div className="btn-row">
              {onRetry && (
                <button type="button" className="btn btn--primary" onClick={onRetry}>
                  Réessayer
                </button>
              )}
              <Link className="btn" href="/">
                Retour à l&apos;accueil
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function digestDe(error: unknown): string | undefined {
  if (error && typeof error === "object" && "digest" in error && typeof error.digest === "string") return error.digest;
  return undefined;
}
