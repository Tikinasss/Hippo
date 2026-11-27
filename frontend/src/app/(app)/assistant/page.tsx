import type { Metadata } from "next";
import { exigerSession } from "@/lib/auth/dal";
import { lireParcours } from "@/lib/api/hippo";
import { Conversation } from "./Conversation";

export const metadata: Metadata = { title: "Assistant" };

export default async function PageAssistant() {
  const session = await exigerSession();
  const parcours = await lireParcours(session);
  return (
    <div className="panel panel--solo">
      <div className="page-head">
        <h1>Assistant Hippo</h1>
        <div className="page-head__meta">
          <span>
            Contexte : <b>{parcours.titre}</b>
          </span>
        </div>
      </div>
      <Conversation ficheHref={`/parcours/${encodeURIComponent(parcours.id)}/fiche`} />
    </div>
  );
}
