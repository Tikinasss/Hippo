import { Chargement } from "@/components/Chargement";

export default function ChargementDonnees() {
  return <Chargement variante="zone" message="Chargement des données locales du service" etapes={["Lecture des hypothèses de référence", "Lecture des valeurs saisies par l'équipe"]} />;
}
