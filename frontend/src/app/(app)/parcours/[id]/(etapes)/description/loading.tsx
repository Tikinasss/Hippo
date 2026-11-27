import { Chargement } from "@/components/Chargement";

export default function ChargementDescription() {
  return <Chargement message="Chargement de la fiche parcours" etapes={["Lecture du parcours", "Lecture des étapes et des pratiques actuelles"]} />;
}
