import { Chargement } from "@/components/Chargement";

export default function ChargementComparaison() {
  return (
    <Chargement
      message="Préparation de la comparaison avant / après"
      etapes={["Application des alternatives retenues", "Nouveau calcul du parcours", "Estimation sur une année"]}
    />
  );
}
