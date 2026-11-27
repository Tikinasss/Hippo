import { Chargement } from "@/components/Chargement";

export default function ChargementRapports() {
  return <Chargement variante="zone" message="Chargement des rapports" etapes={["Lecture des décisions de l'équipe", "Préparation de la fiche action"]} />;
}
