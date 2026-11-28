import type { Metadata } from "next";
import { seDeconnecter } from "@/app/login/actions";
import { LogoHippo } from "@/components/Icones";
import { Arborescence, BarreEtat, BarreMenus, BarreOutils } from "@/components/shell/Navigation";
import { exigerSession } from "@/lib/auth/dal";
import { lireEtat, lireParcours } from "@/lib/api/hippo";
import { dateDuJour } from "@/lib/format";
import "./cadre-mobile.css";

export const metadata: Metadata = { title: "Écoconception des parcours de soins" };

/** Cadre de l'application (titre, menus, barre d'outils, arborescence, barre d'état), réservé aux comptes connectés. */
export default async function CadreApplication({ children }: { children: React.ReactNode }) {
  const session = await exigerSession();
  // Le cadre reste affiché même si l'API est indisponible : l'erreur s'affiche alors dans la zone principale.
  const [etat, parcours] = await Promise.all([
    lireEtat(session).catch(() => null),
    lireParcours(session).catch(() => null),
  ]);
  const service = etat?.equipe.service ?? "Service";
  const etablissement = etat?.equipe.etablissement ?? "Établissement";
  const resume = parcours ? { id: parcours.id, titre: parcours.titre } : null;

  return (
    <div className="app">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="titlebar">
        <span className="titlebar__brand">
          <LogoHippo clair />
          Hippo<span className="titlebar__sub"> – Écoconception des parcours de soins</span>
        </span>
        <div className="titlebar__right">
          <span className="titlebar__who">
            {etablissement} · {service} · {session.nom}
          </span>
          <form action={seDeconnecter}>
            <button type="submit" className="titlebar__logout">
              Déconnexion
            </button>
          </form>
        </div>
      </header>
      <BarreMenus parcoursId={resume?.id ?? null} />
      <BarreOutils parcoursId={resume?.id ?? null} />
      <div className="workspace">
        <Arborescence parcours={resume} service={service} />
        <main id="contenu" className="main">
          {children}
        </main>
      </div>
      <BarreEtat nom={session.nom} equipe={`${service} (${etablissement})`} date={dateDuJour()} />
    </div>
  );
}
