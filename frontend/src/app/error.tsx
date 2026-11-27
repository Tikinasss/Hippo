"use client";

import { digestDe, FenetreErreur } from "@/components/FenetreErreur";

export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="login-desk">
      <FenetreErreur
        titre="Hippo – Erreur"
        message="Une erreur est survenue. Réessayez dans un instant ; si elle persiste, prévenez l'administrateur d'Hippo."
        digest={digestDe(error)}
        onRetry={retry}
      />
    </div>
  );
}
