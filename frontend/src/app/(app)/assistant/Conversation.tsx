"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { BarreProgression } from "@/components/Chargement";
import { Markdown } from "@/components/Markdown";
import { demanderAssistant } from "@/lib/actions";
import type { ReponseAssistant } from "@/lib/api/types";
import { urlExterneSure } from "@/lib/format";

type Message = { role: "vous"; texte: string } | { role: "hippo"; reponse: ReponseAssistant } | { role: "erreur"; texte: string };

const SUGGESTIONS = [
  "Quelles étapes pèsent le plus, et que puis-je changer sans risque pour le patient ?",
  "Explique le calcul de l'étape la plus émettrice",
  "Quelles preuves pour les alternatives retenues ?",
  "Prépare la fiche HAS avec les options retenues",
];

const STATUTS: Record<Exclude<ReponseAssistant["statut"], "ok">, string> = {
  bloquee: "Réponse bloquée par le contrôle des sources.",
  refus: "L'assistant a refusé de répondre.",
  tronquee: "Réponse tronquée.",
  interrompue: "Réponse interrompue.",
};

export function Conversation({ ficheHref }: { ficheHref: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [saisie, setSaisie] = useState("");
  const [conversation, setConversation] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [messages, enCours]);

  function envoyer(texte: string) {
    const q = texte.trim();
    if (!q || enCours) return;
    setSaisie("");
    setMessages((m) => [...m, { role: "vous", texte: q }]);
    demarrer(async () => {
      const r = await demanderAssistant(q, conversation);
      if (r.ok) {
        setConversation(r.donnees.conversation_id);
        setMessages((m) => [...m, { role: "hippo", reponse: r.donnees }]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "erreur", texte: `${r.erreur} Le calcul, les alternatives et la fiche fonctionnent sans l'assistant.` },
        ]);
      }
    });
  }

  return (
    <>
      <fieldset className="group">
        <legend>Conversation</legend>
        <div className="chat" aria-live="polite">
          {messages.length === 0 && (
            <p className="t-muted">
              Posez une question sur le parcours : impact d&apos;une étape, alternatives, preuves, préparation de la fiche HAS.
              Chaque chiffre vient du moteur de calcul et chaque affirmation est sourcée.
            </p>
          )}
          {messages.map((m, i) => {
            if (m.role === "vous")
              return (
                <div key={i} className="msg msg--user">
                  <p className="msg__who">Vous</p>
                  <p>{m.texte}</p>
                </div>
              );
            if (m.role === "erreur")
              return (
                <p key={i} className="alert alert--error" role="alert">
                  ⚠ {m.texte}
                </p>
              );
            const r = m.reponse;
            return (
              <div key={i} className="msg">
                <p className="msg__who">Hippo</p>
                {r.statut !== "ok" && <p className="t-warn">⚠ {STATUTS[r.statut]}</p>}
                <Markdown texte={r.reponse} />
                {r.fiche_url && (
                  <p>
                    <a className="btn btn--small" href={ficheHref} target="_blank" rel="noopener noreferrer">
                      Ouvrir la fiche action HAS
                    </a>
                  </p>
                )}
                {r.references.length > 0 && (
                  <ol className="refs">
                    {r.references.map((ref) => {
                      const url = urlExterneSure(ref.url);
                      return (
                        <li key={ref.numero} id={`ref-${ref.numero}`}>
                          {url ? (
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              {ref.citation}
                            </a>
                          ) : (
                            ref.citation
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            );
          })}
          {enCours && (
            <div role="status">
              <p className="t-small">
                Hippo consulte le moteur de calcul et les sources<span className="spinner-dots" />
              </p>
              <BarreProgression compacte />
            </div>
          )}
          <div ref={fin} />
        </div>
      </fieldset>

      <form
        className="skeleton"
        onSubmit={(e) => {
          e.preventDefault();
          envoyer(saisie);
        }}
      >
        <div className="chips">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className="btn btn--small" disabled={enCours} onClick={() => envoyer(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="composer">
          <label htmlFor="question" className="visually-hidden">
            Votre question
          </label>
          <input
            id="question"
            className="field"
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder="Posez une question…"
            autoComplete="off"
            maxLength={4000}
          />
          <button type="submit" className="btn btn--primary" disabled={enCours || !saisie.trim()}>
            Envoyer
          </button>
          <button
            type="button"
            className="btn"
            disabled={enCours || messages.length === 0}
            onClick={() => {
              setMessages([]);
              setConversation(null);
            }}
          >
            Nouvelle conversation
          </button>
        </div>
        <p className="note">Hippo cite ses sources. Les décisions cliniques restent à l&apos;équipe soignante.</p>
      </form>
    </>
  );
}
