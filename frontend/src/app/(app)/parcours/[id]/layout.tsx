import { notFound } from "next/navigation";
import { exigerSession } from "@/lib/auth/dal";
import { lireParcours } from "@/lib/api/hippo";

/** Vérifie que le parcours demandé est bien celui de l'équipe du compte connecté. */
export default async function LayoutParcours({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, exigerSession()]);
  const parcours = await lireParcours(session);
  if (id !== parcours.id && id !== encodeURIComponent(parcours.id)) notFound();
  return children;
}
