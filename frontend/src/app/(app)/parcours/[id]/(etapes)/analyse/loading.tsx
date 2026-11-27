import { Chargement } from "@/components/Chargement";

export default function ChargementAnalyse() {
  return (
    <Chargement
      message="Analyse du parcours en cours"
      etapes={["Calcul des émissions par étape (bas, central, haut)", "Repérage des points chauds", "Recherche des alternatives sourcées"]}
    />
  );
}
