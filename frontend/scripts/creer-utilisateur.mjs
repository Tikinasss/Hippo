#!/usr/bin/env node
/**
 * Crée ou met à jour un compte Hippo dans le fichier des comptes (par défaut config/users.json).
 *
 *   npm run utilisateur -- --identifiant c.morel --nom "Dr C. Morel" --equipe demo
 *   npm run utilisateur -- --identifiant c.morel --desactiver
 *
 * Le mot de passe est demandé au clavier (non affiché). Sans terminal interactif, il est lu sur l'entrée standard.
 * Avec --generer, un mot de passe aléatoire est créé et affiché une seule fois.
 * Seule l'empreinte scrypt est enregistrée, jamais le mot de passe.
 */
import { randomBytes, scrypt } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

const { values: o } = parseArgs({
  options: {
    identifiant: { type: "string" },
    nom: { type: "string" },
    equipe: { type: "string", default: "demo" },
    fichier: { type: "string", default: process.env.HIPPO_USERS_FILE || "config/users.json" },
    generer: { type: "boolean", default: false },
    desactiver: { type: "boolean", default: false },
  },
});

const echec = (m) => {
  console.error(`Erreur : ${m}`);
  process.exit(1);
};

if (!o.identifiant || !/^[a-z0-9._@-]{2,64}$/i.test(o.identifiant)) echec("--identifiant requis (2 à 64 caractères : lettres, chiffres, . _ @ -).");
if (!/^[a-z0-9_-]{1,64}$/i.test(o.equipe)) echec("--equipe invalide.");

const chemin = path.resolve(process.cwd(), o.fichier);
let donnees = { utilisateurs: [] };
try {
  donnees = JSON.parse(await readFile(chemin, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") echec(`lecture de ${chemin} impossible : ${e.message}`);
}
const existant = donnees.utilisateurs.find((u) => u.identifiant.toLowerCase() === o.identifiant.toLowerCase());

async function enregistrer() {
  await mkdir(path.dirname(chemin), { recursive: true });
  const tmp = `${chemin}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(donnees, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(tmp, chemin);
}

if (o.desactiver) {
  if (!existant) echec(`compte inconnu : ${o.identifiant}`);
  existant.actif = false;
  await enregistrer();
  console.log(`Compte ${existant.identifiant} désactivé : ses sessions sont refusées dès maintenant.`);
  process.exit(0);
}

function lireMasque(invite) {
  return new Promise((ok) => {
    const entree = process.stdin;
    if (!entree.isTTY) {
      let tout = "";
      entree.setEncoding("utf8");
      entree.on("data", (d) => (tout += d));
      entree.on("end", () => ok(tout.split(/\r?\n/)[0]));
      return;
    }
    process.stdout.write(invite);
    entree.setRawMode(true);
    entree.resume();
    entree.setEncoding("utf8");
    let mdp = "";
    const surTouche = (c) => {
      if (c === "\r" || c === "\n" || c === "\u0004") {
        entree.setRawMode(false);
        entree.pause();
        entree.off("data", surTouche);
        process.stdout.write("\n");
        ok(mdp);
      } else if (c === "\u0003") {
        process.exit(130);
      } else if (c === "\u007f" || c === "\b") {
        mdp = mdp.slice(0, -1);
      } else {
        mdp += c;
      }
    };
    entree.on("data", surTouche);
  });
}

let mdp;
if (o.generer) {
  mdp = randomBytes(15).toString("base64url");
} else {
  mdp = await lireMasque("Mot de passe (12 caractères au moins) : ");
  if (process.stdin.isTTY) {
    const confirmation = await lireMasque("Confirmez le mot de passe : ");
    if (confirmation !== mdp) echec("les deux saisies diffèrent.");
  }
}
if (mdp.length < 12) echec("mot de passe trop court (12 caractères au moins).");
if (mdp.length > 256) echec("mot de passe trop long (256 caractères au plus).");

// Mêmes paramètres que src/lib/auth/password.ts
const N = 32768, R = 8, P = 1;
const sel = randomBytes(16);
const cle = await new Promise((ok, ko) =>
  scrypt(mdp.normalize("NFKC"), sel, 32, { N, r: R, p: P, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? ko(e) : ok(k))),
);
const empreinte = ["scrypt", N, R, P, sel.toString("base64url"), cle.toString("base64url")].join(":");

if (existant) {
  existant.motDePasse = empreinte;
  existant.equipe = o.equipe;
  existant.actif = true;
  if (o.nom) existant.nom = o.nom;
} else {
  if (!o.nom) echec("--nom requis pour un nouveau compte (nom affiché, ex. « Dr C. Morel »).");
  donnees.utilisateurs.push({ identifiant: o.identifiant, nom: o.nom, equipe: o.equipe, motDePasse: empreinte, actif: true });
}
await enregistrer();
console.log(`Compte ${o.identifiant} ${existant ? "mis à jour" : "créé"} (équipe ${o.equipe}) dans ${chemin}.`);
if (o.generer) console.log(`Mot de passe généré (affiché une seule fois) : ${mdp}`);
