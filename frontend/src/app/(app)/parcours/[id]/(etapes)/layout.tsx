import { Onglets } from "@/components/shell/Navigation";

/** Les trois écrans des maquettes, reliés par des onglets : Description, Analyse, Comparaison. */
export default async function LayoutEtapes({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <Onglets parcoursId={id} />
      {children}
    </>
  );
}
