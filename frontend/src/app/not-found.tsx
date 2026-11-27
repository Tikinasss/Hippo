import Link from "next/link";
import { connection } from "next/server";
import { IconeInfo, LogoHippo } from "@/components/Icones";

export default async function Introuvable() {
  // rendu à la demande : la page reçoit le nonce CSP de la requête
  await connection();
  return (
    <div className="login-desk">
      <div className="dialog" role="alert">
        <div className="dialog__title">
          <LogoHippo clair />
          <span>Hippo – Page introuvable</span>
        </div>
        <div className="dialog__body">
          <div className="dialog__message">
            <IconeInfo />
            <p>Cette page n&apos;existe pas ou n&apos;est pas accessible avec votre compte.</p>
          </div>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/">
              Retour à l&apos;accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
