"use client";

import { useOptimistic, useState, useTransition } from "react";
import { BarreProgression } from "@/components/Chargement";
import { deciderAlternative } from "@/lib/actions";
import type { StatutDecision } from "@/lib/api/types";
import { kg } from "@/lib/format";

type Ligne = { id: string; titre: string; gain: number; validee: boolean; statut: StatutDecision };

/** Cases à cocher des alternatives : cocher = retenir, décocher = revenir à « à décider ». */
export function AlternativesRetenues({ lignes }: { lignes: Ligne[] }) {
  const [vues, appliquer] = useOptimistic(lignes, (etat, maj: { id: string; statut: StatutDecision }) =>
    etat.map((l) => (l.id === maj.id ? { ...l, statut: maj.statut } : l)),
  );
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);

  function basculer(l: Ligne, coche: boolean) {
    const statut: StatutDecision = coche ? "retenue" : "aucune";
    setErreur(null);
    demarrer(async () => {
      appliquer({ id: l.id, statut });
      const r = await deciderAlternative(l.id, statut);
      if (!r.ok) setErreur(r.erreur);
    });
  }

  return (
    <>
      {erreur && (
        <p className="alert alert--error" role="alert">
          ⚠ {erreur}
        </p>
      )}
      {vues.length === 0 && <p className="t-muted">Aucune alternative retenue ou à discuter. Choisissez-les dans l&apos;onglet Analyse.</p>}
      {vues.map((l) => (
        <div className="check" key={l.id}>
          <input
            id={`ret-${l.id}`}
            type="checkbox"
            checked={l.statut === "retenue"}
            disabled={enCours}
            onChange={(e) => basculer(l, e.target.checked)}
          />
          <label htmlFor={`ret-${l.id}`}>
            {l.titre}{" "}
            {l.statut === "a_discuter" ? (
              <span className="t-warn">(⚠ à discuter en équipe · −{kg(l.gain)})</span>
            ) : l.validee ? (
              <span className="t-good">(✔ validée · −{kg(l.gain)})</span>
            ) : (
              <span className="t-warn">(⚠ preuve partielle · −{kg(l.gain)})</span>
            )}
          </label>
        </div>
      ))}
      {enCours && (
        <div role="status" aria-live="polite">
          <p className="t-small">
            Nouveau calcul en cours<span className="spinner-dots" />
          </p>
          <BarreProgression compacte />
        </div>
      )}
    </>
  );
}

export function BoutonImprimer() {
  return (
    <button type="button" className="btn" onClick={() => window.print()}>
      Imprimer
    </button>
  );
}
