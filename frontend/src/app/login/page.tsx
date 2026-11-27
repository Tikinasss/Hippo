import type { Metadata } from "next";
import { LogoHippo } from "@/components/Icones";
import { cheminInterne } from "@/lib/auth/redirect";
import { aucunCompte } from "@/lib/auth/users";
import { config, enProduction } from "@/lib/config";
import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PageConnexion({ searchParams }: Props) {
  const q = await searchParams;
  const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const suivant = cheminInterne(un(q.suivant));
  const message =
    un(q.deconnecte) === "1"
      ? "Vous êtes déconnecté."
      : un(q.expire) === "1"
        ? "Votre session a expiré. Reconnectez-vous pour continuer."
        : null;
  // Aide au premier lancement, en développement seulement (ne révèle rien en production).
  const aideInstallation = !enProduction() && (await aucunCompte());

  return (
    <div className="login-desk">
      <div className="window">
        <div className="dialog__title">
          <LogoHippo clair />
          <span>Hippo – Connexion</span>
        </div>
        <div className="window__body">
          <div className="window__brand">
            <LogoHippo taille={36} />
            <div>
              <strong>Hippo</strong>
              <span className="t-muted">Écoconception des parcours de soins</span>
            </div>
          </div>
          {message && (
            <p className="alert alert--info" role="status">
              {message}
            </p>
          )}
          {aideInstallation && (
            <p className="alert alert--info">
              Aucun compte n&apos;est configuré ({config().HIPPO_USERS_FILE}). Créez-en un : npm run utilisateur --
              --identifiant prenom.nom --nom &quot;Dr Prénom Nom&quot; --equipe demo
            </p>
          )}
          <FormulaireConnexion suivant={suivant} />
          <p className="note">
            ⓘ Accès réservé aux équipes autorisées de l&apos;établissement. Hippo travaille sur des parcours types :
            ne saisissez aucune donnée de patient.
          </p>
        </div>
        <div className="window__status">
          <span>Prêt</span>
          <span>Session limitée à {config().HIPPO_SESSION_TTL_HOURS} h</span>
        </div>
      </div>
      <p className="login-foot">Hippo · prototype AI for Health · l&apos;IA propose, l&apos;équipe soignante décide</p>
    </div>
  );
}
