# Interface Hippo (Next.js 16, TypeScript)

Écrans issus des maquettes « Hippo – Maquette de l'application » : thème de logiciel hospitalier classique
(barre de titre, menus, barre d'outils, arborescence, onglets, cadres à légende, barre d'état).

| Écran | Adresse | Contenu |
| --- | --- | --- |
| Connexion | `/login` | Identifiant + mot de passe, session signée |
| 1 · Description | `/parcours/<id>/description` | Identification, périmètre, étapes du parcours |
| 2 · Analyse | `/parcours/<id>/analyse` | Synthèse, résultats par étape, détail du calcul, alternatives et décisions |
| 3 · Comparaison | `/parcours/<id>/comparaison` | Avant / après, détail par étape, alternatives retenues, exports |
| Paramètres | `/parcours/<id>/donnees` | Valeurs locales du service à la place des hypothèses, historique |
| Rapports | `/parcours/<id>/rapports` | Fiche action HAS (PDF), export Excel, historique des décisions |
| Bibliothèque | `/bibliotheque/sources` | Sources et hypothèses du calcul |
| Aide (assistant) | `/assistant` | Assistant IA sourcé |

Chaque écran a son chargement aux couleurs de l'application (squelette grisé + fenêtre de progression à blocs),
dans `loading.tsx` ; les actions (décisions, saisies, assistant) affichent une barre de progression en ligne.

## Démarrer en développement

```bash
npm install
cp .env.example .env.local            # puis renseigner HIPPO_SESSION_SECRET (et HIPPO_API_TOKEN, voir plus bas)
npm run utilisateur -- --identifiant c.morel --nom "Dr C. Morel" --equipe demo   # mot de passe demandé au clavier
npm run dev                            # http://localhost:3000 (l'API doit tourner sur HIPPO_API_URL)
```

`--generer` crée un mot de passe aléatoire affiché une seule fois. `--desactiver` coupe un compte (ses sessions sont
refusées immédiatement). Le fichier des comptes (`config/users.json`) n'est jamais commité.

Vérifications : `npm run typecheck`, `npm run lint`, `npm run build`.

## Sécurité

- **Le navigateur ne parle qu'à Next.** Il n'y a plus de relais `/api/*` vers FastAPI : pages, routes et actions
  serveur appellent l'API côté serveur (`src/lib/api`), après vérification de la session. L'adresse et le jeton de
  l'API ne quittent jamais le serveur.
- **Jeton interface ↔ API** (`HIPPO_API_TOKEN`, même valeur des deux côtés) : l'API refuse tout appel sans ce jeton
  (sauf `/api/sante`). Personne ne peut contourner la connexion en appelant le port de l'API.
- **Équipe et auteur imposés par la session.** Un compte est rattaché à une équipe : l'équipe n'est plus lue dans
  l'URL, et chaque décision ou saisie est signée du nom du compte connecté (plus de champ « Vous êtes »).
- **Sessions** : JWT HS256 (jose) dans un cookie `httpOnly`, `SameSite=Strict`, `Secure` + préfixe `__Host-` en HTTPS,
  durée limitée (8 h par défaut). Chaque requête revérifie la signature, puis que le compte existe, est actif et
  appartient à la même équipe (`src/lib/auth/dal.ts`) ; le proxy n'est qu'une première barrière.
- **Mots de passe** : scrypt (N=32768), sel aléatoire, comparaison à temps constant, vérification factice pour un
  identifiant inconnu (pas d'énumération de comptes), message d'erreur unique.
- **Force brute** : 5 échecs par identifiant et 30 par adresse en 15 min (en mémoire : une instance ; Redis au-delà).
- **CSRF** : actions serveur protégées par Next (contrôle de l'Origin) + cookie `SameSite=Strict`.
- **XSS** : CSP stricte avec nonce par requête (`src/proxy.ts`), sans `unsafe-inline` pour les scripts ni pour les
  styles en production ; aucun `dangerouslySetInnerHTML` ; liens externes limités à http(s). La fiche HTML de l'API
  est servie dans un document isolé (`sandbox`, aucun réseau).
- **Redirection ouverte** : le paramètre `?suivant=` n'accepte qu'un chemin interne.
- **En-têtes** : `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`,
  COOP/CORP, HSTS en HTTPS, `X-Powered-By` retiré, `noindex`.
- **Validation** : toutes les entrées des actions et routes passent par zod ; les erreurs techniques ne sont pas
  montrées à l'écran (message neutre + journal serveur).
- **Export Excel** : cellules neutralisées contre l'injection de formules.
- **Journal d'audit** : connexions réussies, échouées et bloquées (JSON sur la sortie standard, sans mot de passe).

### Variables d'environnement

Voir `.env.example`. En production, `HIPPO_SESSION_SECRET` est obligatoire et `HIPPO_HTTPS` vaut `true` par défaut.
Derrière un relais inverse de confiance, `HIPPO_TRUST_PROXY=true` pour que la limite par adresse IP utilise
`X-Forwarded-For`. Avec plusieurs instances, définir aussi `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
