import { redirect } from "next/navigation";
import { exigerSession } from "@/lib/auth/dal";
import { lireParcours } from "@/lib/api/hippo";

/** Accueil : ouvre la description du parcours de l'équipe. */
export default async function Accueil() {
  const session = await exigerSession();
  const parcours = await lireParcours(session);
  redirect(`/parcours/${encodeURIComponent(parcours.id)}/description`);
}
