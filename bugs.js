/* Bugs visuels volontaires — chargé uniquement par index.html et classique.html.
   Déclenche, à intervalles aléatoires, de courts « bugs » (voir bugs.css) et brouille un titre.
   Désactivé si l'utilisateur demande moins d'animations. */
(() => {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const body = document.body;
  const alea = (min, max) => min + Math.random() * (max - min);

  function jouer(classe, duree) {
    body.classList.add(classe);
    window.setTimeout(() => body.classList.remove(classe), duree);
  }

  // Brouille quelques secondes un titre en remplaçant des lettres par des symboles.
  const CIBLES = ".hero h1, .hero h2, .hero h3, .hero h4, .progression h2, .collection h3";
  const SYMBOLES = "#%&@$?!/\\<>[]{}░▒▓";
  let brouillageEnCours = false;
  function brouiller() {
    if (brouillageEnCours) return;
    const titres = [...document.querySelectorAll(CIBLES)]
      .filter(el => el.children.length === 0 && el.textContent.trim());
    if (!titres.length) return;
    const el = titres[Math.floor(Math.random() * titres.length)];
    const original = el.textContent;
    brouillageEnCours = true;
    el.setAttribute("aria-label", original.trim());
    let etape = 0;
    const minuteur = window.setInterval(() => {
      etape += 1;
      if (etape > 5) {
        window.clearInterval(minuteur);
        el.textContent = original;
        el.removeAttribute("aria-label");
        brouillageEnCours = false;
        return;
      }
      el.textContent = [...original].map(c =>
        c === " " || Math.random() > 0.35 ? c : SYMBOLES[Math.floor(Math.random() * SYMBOLES.length)]
      ).join("");
    }, 70);
  }

  const BUGS = [
    () => jouer("b-titre", 600),
    () => jouer("b-image", 700),
    () => jouer("b-logo", 450),
    () => { body.style.setProperty("--tear-y", `${alea(10, 85).toFixed(0)}%`); jouer("b-tear", 500); },
    brouiller,
    () => { jouer("b-titre", 600); brouiller(); }
  ];

  function planifier() {
    window.setTimeout(() => {
      if (!document.hidden) BUGS[Math.floor(Math.random() * BUGS.length)]();
      planifier();
    }, alea(2500, 7000));
  }
  planifier();
})();
