import { Chargement } from "@/components/Chargement";

/** Démarrage : affiché pendant la vérification de la session et le premier chargement du cadre. */
export default function ChargementInitial() {
  return <Chargement variante="plein" message="Démarrage d'Hippo" etapes={["Vérification de la session", "Connexion au service Hippo"]} />;
}
