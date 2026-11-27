// Icônes au trait, reprises des maquettes (couleur du titre). Décoratives : aria-hidden.

const trait = { fill: "none", stroke: "#2B4C7E", strokeWidth: 1.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Svg({ children, taille = 18 }: { children: React.ReactNode; taille?: number }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 18 18" focusable="false">
      {children}
    </svg>
  );
}

export const IconeFiche = () => (
  <Svg>
    <path d="M4 2h7l3 3v11H4zM11 2v3h3M6.5 9h5M6.5 12h5" {...trait} />
  </Svg>
);

export const IconeAnalyser = () => (
  <Svg>
    <circle cx="8" cy="8" r="5" {...trait} />
    <path d="M12 12l4 4" {...trait} strokeWidth={1.6} />
  </Svg>
);

export const IconeComparer = () => (
  <Svg>
    <path d="M4 15V8M9 15V3M14 15V10M2 16h14" {...trait} strokeWidth={1.6} />
  </Svg>
);

export const IconeDonnees = () => (
  <Svg>
    <path d="M3 4h12M3 9h12M3 14h12" {...trait} />
    <path d="M6 2.5v3M11 7.5v3M8 12.5v3" {...trait} strokeWidth={1.8} />
  </Svg>
);

export const IconeAssistant = () => (
  <Svg>
    <path d="M2.5 3.5h13v8h-7l-3.5 3v-3h-2.5z" {...trait} />
    <path d="M6 7.5h.01M9 7.5h.01M12 7.5h.01" {...trait} strokeWidth={2} />
  </Svg>
);

export const IconeImprimer = () => (
  <Svg>
    <path d="M5 7V2h8v5M3 7h12v6H3zM5 11h8v5H5z" {...trait} />
  </Svg>
);

export const IconeExporter = () => (
  <Svg>
    <path d="M9 2v9M5.5 5.5L9 2l3.5 3.5M3 11v5h12v-5" {...trait} />
  </Svg>
);

export const IconeRapport = () => (
  <Svg>
    <path d="M3 2h12v14H3zM6 6h6M6 9h6M6 12h3" {...trait} />
  </Svg>
);

/** Logo Hippo : cadre arrondi et lettre H, sobre comme les icônes de la barre d'outils. */
export function LogoHippo({ taille = 18, clair = false }: { taille?: number; clair?: boolean }) {
  const c = clair ? "#FFFFFF" : "#2B4C7E";
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 18 18" focusable="false">
      <rect x="1.5" y="1.5" width="15" height="15" rx="3" fill="none" stroke={c} strokeWidth="1.4" />
      <path d="M6 5v8M12 5v8M6 9h6" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconeInfo({ taille = 32 }: { taille?: number }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 32 32" focusable="false">
      <circle cx="16" cy="16" r="13" fill="#EEF4FB" stroke="#2B5C9E" strokeWidth="1.6" />
      <path d="M16 14v9M16 9.5v.5" fill="none" stroke="#2B5C9E" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconeAlerte({ taille = 32 }: { taille?: number }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 32 32" focusable="false">
      <path d="M16 3l14 25H2z" fill="#FFF4CE" stroke="#9A5B00" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 12v8M16 24v.5" fill="none" stroke="#9A5B00" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Barre de part (SVG : largeur en attribut, compatible avec une CSP sans styles en ligne). */
export function BarrePart({ part, couleur, largeur = 60 }: { part: number; couleur: string; largeur?: number }) {
  const p = Math.max(0, Math.min(1, part));
  return (
    <svg aria-hidden="true" width={largeur} height="10" viewBox={`0 0 ${largeur} 10`} focusable="false">
      <rect x="0.5" y="0.5" width={largeur - 1} height="9" fill="#E1E6EC" stroke="#B8C2CC" />
      <rect x="1" y="1" width={Math.max(0, (largeur - 2) * p)} height="8" fill={couleur} />
    </svg>
  );
}
