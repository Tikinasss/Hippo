import { LogoHippo } from "./Icones";

type Props = {
  /** texte principal, ex. « Analyse du parcours en cours » */
  message: string;
  /** opérations en cours, mises en avant tour à tour */
  etapes?: string[];
  /** « panneau » : sous les onglets ; « zone » : dans la zone principale ; « plein » : écran entier */
  variante?: "panneau" | "zone" | "plein";
  /** squelette de page grisé derrière la fenêtre de progression */
  squelette?: boolean;
};

/** Barre de progression à blocs, indéterminée (le temps réel de l'API n'est pas connu à l'avance). */
export function BarreProgression({ compacte = false }: { compacte?: boolean }) {
  return (
    <div className={`progress${compacte ? " progress--inline" : ""}`} aria-hidden="true">
      <div className="progress__blocks" />
    </div>
  );
}

export function FenetreChargement({ message, etapes }: Pick<Props, "message" | "etapes">) {
  return (
    <div className="dialog" role="status" aria-live="polite">
      <div className="dialog__title">
        <LogoHippo clair />
        <span>Hippo</span>
      </div>
      <div className="dialog__body">
        <div className="dialog__message">
          <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" focusable="false">
            <rect x="3" y="5" width="26" height="20" fill="#EEF4FB" stroke="#2B5C9E" strokeWidth="1.4" />
            <path d="M3 10h26" stroke="#2B5C9E" strokeWidth="1.4" />
            <path d="M8 15h12M8 19h8" stroke="#8AA9D1" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="24" cy="23" r="5" fill="#FFFFFF" stroke="#2B4C7E" strokeWidth="1.4" />
            <path d="M24 20.5V23l1.8 1.2" fill="none" stroke="#2B4C7E" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <p>
            <span className="t-strong">{message}</span>
            <span className="spinner-dots" />
            <span className="sub">Merci de patienter, la page s&apos;affichera automatiquement.</span>
          </p>
        </div>
        {etapes && etapes.length > 0 && (
          <ul className="loading-steps">
            {etapes.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <BarreProgression />
      </div>
    </div>
  );
}

function Squelette() {
  return (
    <div className="skeleton" aria-hidden="true">
      <div className="page-head">
        <div className="sk sk--title" />
      </div>
      <div className="group">
        <div className="sk sk--w40" />
        <div className="sk sk--w80" />
        <div className="sk sk--w60" />
      </div>
      <div className="group">
        <div className="sk sk--w40" />
        <div className="sk sk--row" />
        <div className="sk sk--row" />
        <div className="sk sk--row" />
        <div className="sk sk--row" />
      </div>
    </div>
  );
}

/** Écran de chargement aux couleurs de l'application : squelette grisé + fenêtre de progression. */
export function Chargement({ message, etapes, variante = "panneau", squelette = true }: Props) {
  if (variante === "plein") {
    return (
      <div className="loading-zone loading-zone--full">
        <FenetreChargement message={message} etapes={etapes} />
      </div>
    );
  }
  return (
    <div className={`loading-zone${variante === "panneau" ? " loading-zone--panel" : ""}`}>
      {squelette && <Squelette />}
      <div className="loading-zone__overlay">
        <FenetreChargement message={message} etapes={etapes} />
      </div>
    </div>
  );
}
