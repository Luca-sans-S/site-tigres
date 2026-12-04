(() => {
  "use strict";
  const API = window.TigresProgression;
  const plateau = document.getElementById("roue-plateau");
  const bouton = document.getElementById("roue-lancer");
  const resultat = document.getElementById("roue-resultat");
  const info = document.getElementById("roue-info");
  const legende = document.getElementById("roue-legende");
  const pointeur = document.querySelector(".roue-pointeur");
  if (!API || !plateau || !bouton) return;

  const NS = "http://www.w3.org/2000/svg";
  const REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)");
  const DUREE_MS = 5400;
  const COULEURS = { Commune: "#19b75b", Rare: "#3188ff", "Légendaire": "#f5c518", Rien: "#4a4a4a" };
  const LIBELLES = { Commune: "Commune", Rare: "Rare", "Légendaire": "Légendaire", Rien: "Rien" };

  // ---------- Construction de la roue : 1 case = 5 %, donc les cases reflètent exactement les probabilités ----------
  const poids = API.poidsRoulette;
  const TAILLE_CASE = 5;
  const cases = [];
  (() => {
    const total = Object.values(poids).reduce((a, b) => a + b, 0);
    const N = Math.round(total / TAILLE_CASE);
    const nb = type => Math.round(poids[type] / TAILLE_CASE);
    const slots = new Array(N).fill("Commune");
    const prises = new Set();
    const placer = (type, decalage) => {
      const n = nb(type);
      for (let k = 0; k < n; k++) {
        let p = Math.round(decalage + (k * N) / n) % N;
        while (prises.has(p)) p = (p + 1) % N;
        prises.add(p);
        slots[p] = type;
      }
    };
    placer("Légendaire", 0);          // répartition régulière : les raretés sont bien espacées
    placer("Rien", N / 2);
    placer("Rare", N / 8);
    cases.push(...slots);
  })();
  const N = cases.length;
  const ANGLE = 360 / N;

  function pt(angleDeg, rayon) {
    const a = (angleDeg * Math.PI) / 180;
    return [(rayon * Math.sin(a)).toFixed(3), (-rayon * Math.cos(a)).toFixed(3)];
  }
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "-100 -100 200 200");
  svg.setAttribute("aria-hidden", "true");
  let alternance = 0;
  cases.forEach((type, i) => {
    const [x0, y0] = pt(i * ANGLE, 100), [x1, y1] = pt((i + 1) * ANGLE, 100);
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M0 0 L${x0} ${y0} A100 100 0 0 1 ${x1} ${y1} Z`);
    const classe = type === "Commune" ? `case-commune-${alternance++ % 2 ? "b" : "a"}` : `case-${type.toLowerCase()}`;
    path.setAttribute("class", `case ${classe}`);
    svg.appendChild(path);
  });
  plateau.appendChild(svg);

  // Légende (pourcentages calculés depuis les poids réels)
  Object.keys(poids).forEach(type => {
    const li = document.createElement("li");
    li.style.setProperty("--c", COULEURS[type]);
    li.innerHTML = `<i></i>${LIBELLES[type]} ${poids[type]} %`;
    legende.appendChild(li);
  });

  // ---------- Partie ----------
  let rotation = 0;
  let enCours = false;

  function majInfo() {
    const e = API.getEtat();
    info.textContent = e.premierePartieRoulette ? "" : "Première partie : une surprise t'attend !";
  }

  function attendreFin() {
    return new Promise(res => {
      let fini = false;
      const fin = () => { if (!fini) { fini = true; plateau.removeEventListener("transitionend", surFin); res(); } };
      const surFin = e => { if (e.target === plateau && e.propertyName === "transform") fin(); };
      plateau.addEventListener("transitionend", surFin);
      window.setTimeout(fin, (REDUIT.matches ? 100 : DUREE_MS) + 500);   // filet de sécurité
    });
  }

  async function lancer() {
    if (enCours) return;
    enCours = true;
    bouton.disabled = true;
    resultat.className = "";
    resultat.textContent = "";
    info.textContent = "";

    // Le résultat est décidé avant l'animation, mais n'est enregistré qu'à l'arrêt de la roue.
    const tirage = API.tirerRoulette();
    const indices = cases.map((t, i) => (t === tirage.rarete ? i : -1)).filter(i => i >= 0);
    const indice = indices[Math.floor(Math.random() * indices.length)];
    const cible = (indice + 0.15 + Math.random() * 0.7) * ANGLE;      // un point au hasard dans la case gagnante
    const reste = (((-cible - rotation) % 360) + 360) % 360;
    const tours = REDUIT.matches ? 1 : 5 + Math.floor(Math.random() * 3);
    rotation += tours * 360 + reste;

    plateau.style.setProperty("--duree", (REDUIT.matches ? 0.5 : DUREE_MS / 1000) + "s");
    plateau.classList.add("en-cours");
    // Force un recalcul pour que la transition démarre bien depuis l'angle courant.
    void plateau.offsetWidth;
    plateau.style.transform = `rotate(${rotation}deg)`;

    await attendreFin();
    plateau.classList.remove("en-cours");
    pointeur.classList.remove("tic"); void pointeur.offsetWidth; pointeur.classList.add("tic");

    const r = API.terminerRoulette(tirage);
    resultat.textContent = (r.ok ? "🎴 " : "") + r.message;
    if (r.ok) resultat.classList.add(`gain-${r.carte.rarete.toLowerCase()}`);
    majInfo();
    enCours = false;
    bouton.disabled = false;
    if (r.ok && window.TigresGalerie) window.setTimeout(() => window.TigresGalerie.ouvrir(r.carte.id), 900);
  }

  bouton.addEventListener("click", lancer);
  API.debuterRoulette();
  majInfo();
})();
