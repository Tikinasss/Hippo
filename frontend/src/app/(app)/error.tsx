"use client";

import { digestDe, FenetreErreur } from "@/components/FenetreErreur";

export default function ErreurApplication({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <FenetreErreur
      titre="Hippo – Erreur"
      message="Impossible d'afficher cet écran : le service Hippo ne répond pas ou a renvoyé une erreur. Vos décisions déjà enregistrées ne sont pas perdues."
      digest={digestDe(error)}
      onRetry={retry}
    />
  );
}
