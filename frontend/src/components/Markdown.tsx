import { Fragment, type ReactNode } from "react";

/**
 * Rendu minimal du texte de l'assistant : paragraphes, listes, gras, appels de référence [n].
 * Aucun HTML n'est interprété (pas de dangerouslySetInnerHTML) : React échappe tout le texte.
 */
function enLigne(texte: string, cle: string): ReactNode[] {
  return texte.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((m, i) => {
    const k = `${cle}-${i}`;
    if (/^\*\*[^*]+\*\*$/.test(m)) return <strong key={k}>{m.slice(2, -2)}</strong>;
    const ref = m.match(/^\[(\d+)\]$/);
    if (ref)
      return (
        <sup key={k}>
          <a href={`#ref-${ref[1]}`}>[{ref[1]}]</a>
        </sup>
      );
    return <Fragment key={k}>{m}</Fragment>;
  });
}

export function Markdown({ texte }: { texte: string }) {
  const blocs: ReactNode[] = [];
  let liste: { type: "ul" | "ol"; items: string[] } | null = null;
  const fermer = () => {
    if (!liste) return;
    const Balise = liste.type;
    const n = blocs.length;
    blocs.push(
      <Balise key={`l${n}`}>
        {liste.items.map((it, i) => (
          <li key={i}>{enLigne(it, `l${n}-${i}`)}</li>
        ))}
      </Balise>,
    );
    liste = null;
  };
  texte.split("\n").forEach((ligne, i) => {
    const puce = ligne.match(/^\s*[-*•]\s+(.*)$/);
    const num = ligne.match(/^\s*\d+[.)]\s+(.*)$/);
    const element = puce ?? num;
    if (element) {
      const type = puce ? "ul" : "ol";
      if (liste && liste.type !== type) fermer();
      liste ??= { type, items: [] };
      liste.items.push(element[1]);
      return;
    }
    fermer();
    if (ligne.trim()) blocs.push(<p key={`p${i}`}>{enLigne(ligne.replace(/^#+\s*/, ""), `p${i}`)}</p>);
  });
  fermer();
  return <div className="md">{blocs}</div>;
}
