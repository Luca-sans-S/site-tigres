const COULEURS = ["♠", "♥", "♦", "♣"];
const VALEURS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let paquet = [];
let joueur = [];
let croupier = [];
let finie = false;

const elJoueur = document.getElementById("bj-joueur");
const elCroupier = document.getElementById("bj-croupier");
const elScoreJoueur = document.getElementById("bj-score-joueur");
const elScoreCroupier = document.getElementById("bj-score-croupier");
const elResultat = document.getElementById("bj-resultat");
const btnTirer = document.getElementById("bj-tirer");
const btnRester = document.getElementById("bj-rester");
const btnNouvelle = document.getElementById("bj-nouvelle");

function creerPaquet() {
  const p = [];
  for (const c of COULEURS) for (const v of VALEURS) p.push({ v, c });
  for (let i = p.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

function valeurCarte(carte) {
  if (carte.v === "A") return 11;
  if (["J", "Q", "K"].includes(carte.v)) return 10;
  return parseInt(carte.v, 10);
}

function score(main) {
  let total = main.reduce((s, c) => s + valeurCarte(c), 0);
  let as = main.filter(c => c.v === "A").length;
  while (total > 21 && as > 0) { total -= 10; as--; }
  return total;
}

function creerCarte(carte, cachee) {
  const el = document.createElement("div");
  remplirCarte(el, carte, cachee);
  return el;
}

function remplirCarte(el, carte, cachee) {
  if (cachee) {
    el.className = "bj-carte bj-dos";
    el.textContent = "?";
    return;
  }
  const rouge = carte.c === "♥" || carte.c === "♦";
  el.className = "bj-carte" + (rouge ? " rouge" : "");
  el.textContent = carte.v;
  const span = document.createElement("span");
  span.textContent = carte.c;
  el.appendChild(span);
}

// Mise à jour incrémentale : seules les nouvelles cartes sont créées (et animées),
// la carte cachée du croupier se retourne au lieu d'être recréée.
function majMain(conteneur, main, indexCache) {
  while (conteneur.children.length > main.length) conteneur.lastElementChild.remove();
  main.forEach((carte, i) => {
    const cachee = i === indexCache;
    let el = conteneur.children[i];
    if (!el) {
      el = creerCarte(carte, cachee);
      el.classList.add("bj-distribuee");
      el.style.animationDelay = (i < 2 ? i * 90 : 0) + "ms";
      conteneur.appendChild(el);
    } else if (el.classList.contains("bj-dos") && !cachee) {
      remplirCarte(el, carte, false);
      el.classList.add("bj-retournee");
    }
  });
}

function afficherJeu() {
  majMain(elJoueur, joueur, -1);
  majMain(elCroupier, croupier, finie ? -1 : 1);
  elScoreJoueur.textContent = score(joueur);
  elScoreCroupier.textContent = finie ? score(croupier) : valeurCarte(croupier[0]);
}

function terminer(resultat, message, blackjackNaturel = false) {
  if (finie) return;
  finie = true;
  btnTirer.disabled = true;
  btnRester.disabled = true;
  afficherJeu();

  const recompense = window.TigresProgression
    ? window.TigresProgression.enregistrerResultatBlackjack(resultat, blackjackNaturel)
    : null;

  elResultat.textContent = message;
  if (recompense?.ok) {
    elResultat.textContent += " 🎴 " + recompense.message;
  } else if (recompense?.message) {
    elResultat.textContent += " " + recompense.message;
  }
}

function nouvellePartie() {
  if (window.TigresProgression) window.TigresProgression.debuterBlackjack();

  paquet = creerPaquet();
  joueur = [paquet.pop(), paquet.pop()];
  croupier = [paquet.pop(), paquet.pop()];
  finie = false;
  elJoueur.replaceChildren();
  elCroupier.replaceChildren();
  elResultat.textContent = "";
  btnTirer.disabled = false;
  btnRester.disabled = false;
  afficherJeu();

  if (score(joueur) === 21) {
    if (score(croupier) === 21) terminer("egalite", "Égalité : double blackjack !");
    else terminer("victoire", "Blackjack ! Tu gagnes !", true);
  }
}

function tirer() {
  if (finie) return;
  joueur.push(paquet.pop());
  afficherJeu();
  if (score(joueur) > 21) terminer("defaite", "Tu dépasses 21 : tu perds.");
  else if (score(joueur) === 21) rester();
}

function rester() {
  if (finie) return;
  while (score(croupier) < 17) croupier.push(paquet.pop());

  const j = score(joueur);
  const c = score(croupier);
  if (c > 21) terminer("victoire", "Le croupier dépasse 21 : tu gagnes !");
  else if (j > c) terminer("victoire", `Tu gagnes ! ${j} contre ${c}.`);
  else if (j < c) terminer("defaite", `Tu perds. ${j} contre ${c}.`);
  else terminer("egalite", `Égalité : ${j} partout.`);
}

btnTirer.addEventListener("click", tirer);
btnRester.addEventListener("click", rester);
btnNouvelle.addEventListener("click", nouvellePartie);
nouvellePartie();
