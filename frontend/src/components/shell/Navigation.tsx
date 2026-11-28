"use client";

import Link from "next/link";
import { usePathname, useSelectedLayoutSegments } from "next/navigation";
import { useState } from "react";
import {
  IconeAnalyser,
  IconeAssistant,
  IconeComparer,
  IconeDonnees,
  IconeExporter,
  IconeFiche,
  IconeImprimer,
} from "@/components/Icones";

type Ecran = "description" | "analyse" | "comparaison" | "donnees" | "rapports" | "assistant" | "sources" | null;

/** Écran courant, déduit des segments d'URL sous le cadre de l'application. */
function useEcran(): Ecran {
  // les groupes de routes, ex. « (etapes) », ne font pas partie de l'URL
  const s = useSelectedLayoutSegments().filter((x) => !x.startsWith("("));
  if (s[0] === "parcours") return (s[2] as Ecran) ?? null;
  if (s[0] === "assistant") return "assistant";
  if (s[0] === "bibliotheque" && s[1] === "sources") return "sources";
  return null;
}

const courant = (actif: boolean) => (actif ? ("page" as const) : undefined);

export function BarreMenus({ parcoursId }: { parcoursId: string | null }) {
  const e = useEcran();
  const p = parcoursId ? `/parcours/${parcoursId}` : null;
  return (
    <nav aria-label="Menu principal" className="menubar">
      {p && (
        <>
          <Link href={`${p}/description`} aria-current={courant(e === "description")}>
            Parcours
          </Link>
          <Link href={`${p}/analyse`} aria-current={courant(e === "analyse")}>
            Alternatives
          </Link>
          <Link href={`${p}/rapports`} aria-current={courant(e === "rapports")}>
            Rapports
          </Link>
          <Link href={`${p}/donnees`} aria-current={courant(e === "donnees")}>
            Paramètres
          </Link>
        </>
      )}
      <Link href="/bibliotheque/sources" aria-current={courant(e === "sources")}>
        Bibliothèque
      </Link>
      <Link href="/assistant" aria-current={courant(e === "assistant")}>
        Aide (assistant)
      </Link>
    </nav>
  );
}

export function BarreOutils({ parcoursId }: { parcoursId: string | null }) {
  const e = useEcran();
  const p = parcoursId ? `/parcours/${parcoursId}` : null;
  return (
    <div role="toolbar" aria-label="Barre d'outils" className="toolbar no-print">
      {p && (
        <>
          <Link className="tool" href={`${p}/description`} aria-current={courant(e === "description")}>
            <IconeFiche />
            Parcours
          </Link>
          <Link className="tool" href={`${p}/analyse`} aria-current={courant(e === "analyse")}>
            <IconeAnalyser />
            Analyser
          </Link>
          <Link className="tool" href={`${p}/comparaison`} aria-current={courant(e === "comparaison")}>
            <IconeComparer />
            Comparer
          </Link>
          <span aria-hidden="true" className="tool-sep" />
          <Link className="tool" href={`${p}/donnees`} aria-current={courant(e === "donnees")}>
            <IconeDonnees />
            Données
          </Link>
        </>
      )}
      <Link className="tool" href="/assistant" aria-current={courant(e === "assistant")}>
        <IconeAssistant />
        Assistant
      </Link>
      <span aria-hidden="true" className="tool-sep" />
      <button type="button" className="tool" onClick={() => window.print()}>
        <IconeImprimer />
        Imprimer
      </button>
      {p && (
        <a className="tool" href={`${p}/fiche`} target="_blank" rel="noopener noreferrer">
          <IconeExporter />
          Exporter
        </a>
      )}
    </div>
  );
}

export function Arborescence({
  parcours,
  service,
}: {
  parcours: { id: string; titre: string } | null;
  service: string;
}) {
  const e = useEcran();
  const p = parcours ? `/parcours/${parcours.id}` : null;
  const dansParcours = e === "description" || e === "analyse" || e === "comparaison";
  // Sur petit écran, l'arborescence est repliée derrière un bouton. Elle se referme d'elle-même au changement de
  // page : on retient la page sur laquelle elle a été ouverte, sans effet ni écouteur.
  const chemin = usePathname();
  const [ouverteSur, setOuverteSur] = useState<string | null>(null);
  const ouverte = ouverteSur === chemin;
  return (
    <nav aria-label="Arborescence des parcours" className={`sidebar no-print${ouverte ? " is-open" : ""}`}>
      <button
        type="button"
        className="sidebar__toggle"
        aria-expanded={ouverte}
        aria-controls="arborescence"
        onClick={() => setOuverteSur(ouverte ? null : chemin)}
      >
        <span aria-hidden="true">{ouverte ? "▾" : "▸"}</span>
        Parcours et bibliothèque
      </button>
      <div id="arborescence" className="sidebar__body">
        <p className="sidebar__title">Parcours du service</p>
        <ul className="tree">
          <li>
            <span>▾ {service}</span>
          </li>
          {parcours && p ? (
            <li>
              <Link className="indent" href={`${p}/description`} aria-current={courant(dansParcours)}>
                {parcours.titre}
              </Link>
            </li>
          ) : (
            <li>
              <span className="indent muted">Parcours indisponible</span>
            </li>
          )}
          <li>
            <span className="indent muted">Autres parcours : bientôt</span>
          </li>
        </ul>
        <p className="sidebar__title">Bibliothèque</p>
        <ul className="tree">
          {p && (
            <>
              <li>
                <Link href={`${p}/analyse#alternatives`}>Alternatives proposées</Link>
              </li>
              <li>
                <Link href={`${p}/donnees`} aria-current={courant(e === "donnees")}>
                  Données locales du service
                </Link>
              </li>
              <li>
                <Link href={`${p}/rapports`} aria-current={courant(e === "rapports")}>
                  Fiche action et historique
                </Link>
              </li>
            </>
          )}
          <li>
            <Link href="/bibliotheque/sources" aria-current={courant(e === "sources")}>
              Sources et références
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}

const MESSAGES: Record<Exclude<Ecran, null>, string> = {
  description: "Prêt",
  analyse: "Analyse affichée",
  comparaison: "Comparaison prête",
  donnees: "Données locales",
  rapports: "Rapports",
  assistant: "Assistant",
  sources: "Bibliothèque",
};

export function BarreEtat({ nom, equipe, date }: { nom: string; equipe: string; date: string }) {
  const e = useEcran();
  return (
    <div role="status" className="statusbar">
      <span>{e ? MESSAGES[e] : "Prêt"}</span>
      <span>Équipe : {equipe}</span>
      <span>Connecté : {nom}</span>
      <span>Aucune donnée de patient</span>
      <span className="push">{date}</span>
    </div>
  );
}

export function Onglets({ parcoursId }: { parcoursId: string }) {
  const e = useEcran();
  const p = `/parcours/${parcoursId}`;
  const onglets: [Ecran, string][] = [
    ["description", "1. Description"],
    ["analyse", "2. Analyse"],
    ["comparaison", "3. Comparaison"],
  ];
  return (
    <nav aria-label="Étapes de l'analyse" className="tabs">
      {onglets.map(([id, libelle]) => (
        <Link key={id} className="tab" href={`${p}/${id}`} aria-current={courant(e === id)}>
          {libelle}
        </Link>
      ))}
    </nav>
  );
}
