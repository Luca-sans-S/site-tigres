// ---------- Header : se réduit au défilement (transform uniquement, sans recalcul de mise en page) ----------
const entete = document.querySelector('.site-header');
const headerTop = document.querySelector('.header-top');
const navLinks = document.querySelector('.nav-links');

function mesurerHauteurs() {
  if (!headerTop || !navLinks) return;
  const racine = document.documentElement.style;
  racine.setProperty('--h-header-top', `${headerTop.offsetHeight}px`);
  racine.setProperty('--h-nav-links', `${navLinks.offsetHeight}px`);
}
mesurerHauteurs();
window.addEventListener('resize', mesurerHauteurs, { passive: true });
window.addEventListener('load', mesurerHauteurs);

let compact = false;
let rafScroll = 0;
function majHeader() {
  rafScroll = 0;
  const y = window.scrollY;
  // Légère hystérésis : évite le clignotement quand on s'arrête près du seuil.
  const suivant = compact ? y > 4 : y > 10;
  if (suivant !== compact && entete) {
    compact = suivant;
    entete.classList.toggle('compact', compact);
  }
}
window.addEventListener('scroll', () => { if (!rafScroll) rafScroll = requestAnimationFrame(majHeader); }, { passive: true });
majHeader();

// Codes du parcours : chaque code débloque une carte précise (sans doublon).
const CODES_CARTES = {
  "4851": "commune2",   // Lunettes traductrices
  "4612": "commune3",   // Casque de réalité virtuelle
  "3807": "commune4",   // Générateur de cookies Crous
  "5475": "commune5",   // Bio-imprimante d'organes
  "0110": "commune6",   // Carte AWS
  "2034": "commune7",   // TikTok
  "1496": "commune8",   // Steak végétal
  "6263": "commune11",  // Aspirateur autonome
  "0626": "commune13",  // Paiement sans contact
  "1498": "commune14",  // Premier iPhone
  "2017": "commune15",  // Discours de Mélenchon avec hologramme
  "5545": "commune16",  // Gagnant CAN 2025 après CDM 2026
  "1006": "commune1",   // Saut depuis la stratosphère
  "1012": "rare1",      // Première photographie d'un trou noir
  "8542": "rare2",      // Forêt de corail bionique
  "7263": "rare3",      // Cargo à voiles solaires
  "1989": "rare4",      // Chaussures autolaçantes
  "1112": "rare5",      // Voiture volante
  "7845": "rare6",      // Smartphone pliable
  "6314": "rare7",      // Lancement de ChatGPT
  "6767": "legendaire2", // Skibidi Toilet
  "5825": "legendaire4"  // Pangolin comestible
};

const formulaire = document.getElementById("form-code");
if (formulaire) {
  formulaire.addEventListener("submit", (event) => {
    event.preventDefault();
    const champ = document.getElementById("code");
    const message = document.getElementById("erreur");
    const saisie = champ.value.trim();
    const idCarte = Object.prototype.hasOwnProperty.call(CODES_CARTES, saisie) ? CODES_CARTES[saisie] : null;

    if (!idCarte) {
      message.textContent = "Code incorrect";
      champ.value = "";
      return;
    }
    const resultat = window.TigresProgression?.debloquerCarte(idCarte, "code");
    message.textContent = resultat?.message || "Récompense indisponible.";
    champ.value = "";
  });
}

// Les jeux (Blackjack, Roulette) s'ouvrent exclusivement depuis les boutons du site.
function brancherAccesJeu(idBouton, cleSession, page, debuter) {
  const bouton = document.getElementById(idBouton);
  if (!bouton) return;
  bouton.addEventListener("click", () => {
    const resultat = window.TigresProgression?.[debuter]();
    sessionStorage.setItem(cleSession, "1");
    if (resultat?.message) bouton.textContent = resultat.message;
    window.setTimeout(() => { window.location.href = page; }, 350);
  });
}
brancherAccesJeu("btn-blackjack-site", "tigres-bj-entree", "bj.html", "debuterBlackjack");
brancherAccesJeu("btn-roulette-site", "tigres-roue-entree", "roulette.html", "debuterRoulette");

const boutonReset = document.getElementById("reset");
if (boutonReset) {
  boutonReset.addEventListener("click", () => {
    if (confirm("Effacer toutes tes cartes ?")) {
      window.TigresProgression?.reinitialiserCollection();
    }
  });
}

const boutonTout = document.getElementById("tout-debloquer");
if (boutonTout) {
  boutonTout.addEventListener("click", () => {
    window.TigresProgression?.toutDebloquer();
  });
}
