/* Galerie de la collection : tri, filtres par rareté, rendu incrémental et agrandissement des cartes.
   Dépend de collection.js (window.TigresProgression) et réagit à l'évènement « tigres:maj ». */
(() => {
  "use strict";

  const conteneur = document.getElementById("cartes");
  const progression = window.TigresProgression;
  if (!conteneur || !progression) return;

  const REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)");
  const CLE_PREFS = "tigres-affichage-v1";
  const RANG = { "Commune": 0, "Rare": 1, "Légendaire": 2, "Spéciale": 3 };
  const FILTRES = [
    { rarete: "Commune", classe: "commune", libelle: "Communes" },
    { rarete: "Rare", classe: "rare", libelle: "Rares" },
    { rarete: "Légendaire", classe: "légendaire", libelle: "Légendaires" },
    { rarete: "Spéciale", classe: "spéciale", libelle: "Spéciale" }
  ];
  const TRIS = [
    ["defaut", "Ordre de la collection"],
    ["date-desc", "Date d'obtention : plus récentes d'abord"],
    ["date-asc", "Date d'obtention : plus anciennes d'abord"],
    ["rarete-desc", "Rareté : de la plus rare à la moins rare"],
    ["rarete-asc", "Rareté : de la moins rare à la plus rare"],
    ["az", "Alphabétique : A → Z"],
    ["za", "Alphabétique : Z → A"]
  ];
  const collateur = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

  const cartes = progression.getCartes();
  const ordreDefaut = new Map(cartes.map((c, i) => [c.id, i]));
  const parId = new Map(cartes.map(c => [c.id, c]));

  // ---------- Préférences (tri / filtres) ----------
  let prefs = { tri: "defaut", raretes: [], masquerVerrouillees: false };
  try {
    const p = JSON.parse(localStorage.getItem(CLE_PREFS));
    if (p && TRIS.some(([v]) => v === p.tri)) {
      prefs = {
        tri: p.tri,
        raretes: Array.isArray(p.raretes) ? p.raretes.filter(r => r in RANG) : [],
        masquerVerrouillees: !!p.masquerVerrouillees
      };
    }
  } catch { /* préférences indisponibles */ }
  const sauverPrefs = () => { try { localStorage.setItem(CLE_PREFS, JSON.stringify(prefs)); } catch {} };

  // ---------- Barre d'outils ----------
  const barre = document.createElement("div");
  barre.className = "outils-collection";
  barre.innerHTML = `
    <label class="outil-tri">
      <span>Trier par</span>
      <select id="tri-cartes">${TRIS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>
    </label>
    <div class="outil-filtres" role="group" aria-label="Filtrer par rareté">
      ${FILTRES.map(f => `<button type="button" class="filtre filtre-${f.classe}" data-rarete="${f.rarete}" aria-pressed="false">${f.libelle}</button>`).join("")}
    </div>
    <label class="outil-check"><input type="checkbox" id="masquer-verrouillees"><span>Masquer les cartes verrouillées</span></label>
    <p class="outil-compte" id="compte-affichees" role="status" aria-live="polite"></p>`;
  conteneur.parentNode.insertBefore(barre, conteneur);

  const selTri = barre.querySelector("#tri-cartes");
  const caseMasquer = barre.querySelector("#masquer-verrouillees");
  const boutonsFiltre = [...barre.querySelectorAll(".filtre")];
  const compteAffichees = barre.querySelector("#compte-affichees");
  const vide = document.createElement("p");
  vide.className = "collection-vide";
  vide.textContent = "Aucune carte ne correspond à ce filtre.";
  vide.hidden = true;
  conteneur.after(vide);

  function syncControles() {
    selTri.value = prefs.tri;
    caseMasquer.checked = prefs.masquerVerrouillees;
    boutonsFiltre.forEach(b => b.setAttribute("aria-pressed", String(prefs.raretes.includes(b.dataset.rarete))));
  }

  // ---------- Éléments de cartes (créés une fois, réutilisés) ----------
  const elements = new Map();   // id -> élément courant
  const etatPrec = new Map();   // id -> obtenue ?
  let ordreObtention = new Map();
  let premierRendu = true;
  let visibles = [];            // cartes obtenues affichées, dans l'ordre (pour la visionneuse)

  function creerElement(carte, obtenue) {
    const classes = `carte-innovation rarete-${carte.rarete.toLowerCase()}`;
    if (!obtenue) {
      const el = document.createElement("div");
      el.className = `${classes} verrouillee`;
      el.title = `Carte ${carte.rarete} verrouillée`;
      el.innerHTML = '<div class="dos-carte">???</div>';
      return el;
    }
    const el = document.createElement("button");
    el.type = "button";
    el.className = `${classes} obtenue`;
    el.dataset.id = carte.id;
    el.title = `${carte.nom} — ${carte.rarete}`;
    el.setAttribute("aria-label", `Agrandir la carte ${carte.nom} (${carte.rarete})`);
    const img = new Image();
    img.src = carte.image;
    img.alt = carte.nom;
    img.loading = "lazy";
    img.decoding = "async";
    img.draggable = false;
    img.addEventListener("error", () => {
      img.replaceWith(Object.assign(document.createElement("div"), { className: "image-manquante", textContent: "Image indisponible" }));
    }, { once: true });
    el.appendChild(img);
    return el;
  }

  // ---------- Tri / filtres ----------
  function comparateur(tri) {
    const defaut = (a, b) => ordreDefaut.get(a.id) - ordreDefaut.get(b.id);
    const date = (a, b, sens) => {
      const ia = ordreObtention.get(a.id), ib = ordreObtention.get(b.id);
      if (ia === undefined || ib === undefined) return ia === ib ? defaut(a, b) : (ia === undefined ? 1 : -1);
      return (ia - ib) * sens;
    };
    // Les cartes verrouillées ont un nom secret : elles restent toujours en fin de liste, dans l'ordre de base.
    const nom = (a, b, sens) => {
      const oa = ordreObtention.has(a.id), ob = ordreObtention.has(b.id);
      if (!oa || !ob) return oa === ob ? defaut(a, b) : (oa ? -1 : 1);
      return collateur.compare(a.nom, b.nom) * sens || defaut(a, b);
    };
    const rarete = (a, b, sens) => {
      const d = (RANG[a.rarete] - RANG[b.rarete]) * sens;
      if (d) return d;
      const oa = ordreObtention.has(a.id), ob = ordreObtention.has(b.id);
      return oa === ob ? defaut(a, b) : (oa ? -1 : 1);
    };
    switch (tri) {
      case "date-desc": return (a, b) => date(a, b, -1);
      case "date-asc": return (a, b) => date(a, b, 1);
      case "rarete-desc": return (a, b) => rarete(a, b, -1);
      case "rarete-asc": return (a, b) => rarete(a, b, 1);
      case "az": return (a, b) => nom(a, b, 1);
      case "za": return (a, b) => nom(a, b, -1);
      default: return defaut;
    }
  }

  function animerReordonnancement(avant) {
    if (REDUIT.matches || !avant) return;
    elements.forEach(el => {
      if (el.hidden) return;
      const ancien = avant.get(el);
      const r = el.getBoundingClientRect();
      if (!ancien) {
        el.animate([{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
        return;
      }
      const dx = ancien.left - r.left, dy = ancien.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        { duration: 380, easing: "cubic-bezier(.22,.8,.3,1)" });
    });
  }

  function appliquerOrdre(animer) {
    let avant = null;
    if (animer && !REDUIT.matches) {
      avant = new Map();
      elements.forEach(el => { if (!el.hidden && el.isConnected) avant.set(el, el.getBoundingClientRect()); });
    }
    const filtre = prefs.raretes;
    const liste = [...cartes].sort(comparateur(prefs.tri));
    let nbAffichees = 0, nbObtenues = 0;
    visibles = [];

    liste.forEach((carte, i) => {
      const el = elements.get(carte.id);
      const obtenue = ordreObtention.has(carte.id);
      const cache = (filtre.length && !filtre.includes(carte.rarete)) || (prefs.masquerVerrouillees && !obtenue);
      el.hidden = cache;
      if (!cache) {
        nbAffichees++;
        if (obtenue) { nbObtenues++; visibles.push(carte.id); }
      }
      if (conteneur.children[i] !== el) conteneur.insertBefore(el, conteneur.children[i] || null);
    });

    vide.hidden = nbAffichees > 0;
    compteAffichees.textContent = `${nbAffichees} carte${nbAffichees > 1 ? "s" : ""} affichée${nbAffichees > 1 ? "s" : ""}`
      + (nbAffichees ? ` · ${nbObtenues} obtenue${nbObtenues > 1 ? "s" : ""}` : "");
    animerReordonnancement(avant);
  }

  // ---------- Rendu principal ----------
  function rendre() {
    const obtenues = progression.getObtenues();
    ordreObtention = new Map(obtenues.map((id, i) => [id, i]));
    const nouvelles = [];

    cartes.forEach(carte => {
      const obtenue = ordreObtention.has(carte.id);
      if (elements.has(carte.id) && etatPrec.get(carte.id) === obtenue) return;
      const el = creerElement(carte, obtenue);
      const ancien = elements.get(carte.id);
      if (ancien && ancien.parentNode) ancien.replaceWith(el);
      if (obtenue && etatPrec.has(carte.id)) { el.classList.add("nouvelle"); nouvelles.push(el); }
      elements.set(carte.id, el);
      etatPrec.set(carte.id, obtenue);
    });

    if (premierRendu) {
      let i = 0;
      cartes.forEach(c => { const el = elements.get(c.id); el.style.setProperty("--i", Math.min(i++, 14)); el.classList.add("entree"); });
    }
    appliquerOrdre(false);
    premierRendu = false;
    // Une carte « nouvelle » s'anime une fois puis redevient normale.
    nouvelles.forEach(el => el.addEventListener("animationend", () => el.classList.remove("nouvelle"), { once: true }));
  }

  // ---------- Évènements de la barre ----------
  selTri.addEventListener("change", () => { prefs.tri = selTri.value; sauverPrefs(); appliquerOrdre(true); });
  caseMasquer.addEventListener("change", () => { prefs.masquerVerrouillees = caseMasquer.checked; sauverPrefs(); appliquerOrdre(true); });
  barre.querySelector(".outil-filtres").addEventListener("click", e => {
    const b = e.target.closest(".filtre");
    if (!b) return;
    const r = b.dataset.rarete;
    prefs.raretes = prefs.raretes.includes(r) ? prefs.raretes.filter(x => x !== r) : [...prefs.raretes, r];
    b.setAttribute("aria-pressed", String(prefs.raretes.includes(r)));
    sauverPrefs();
    appliquerOrdre(true);
  });

  // ---------- Visionneuse (carte en grand) ----------
  const dialogue = document.createElement("dialog");
  dialogue.className = "visionneuse";
  dialogue.setAttribute("aria-label", "Carte agrandie");
  dialogue.innerHTML = `
    <button type="button" class="vis-fermer" aria-label="Fermer">×</button>
    <button type="button" class="vis-nav vis-prec" aria-label="Carte précédente">‹</button>
    <figure class="vis-cadre">
      <img class="vis-image" alt="" decoding="async">
      <figcaption><span class="vis-badge"></span><strong class="vis-nom"></strong></figcaption>
    </figure>
    <button type="button" class="vis-nav vis-suiv" aria-label="Carte suivante">›</button>`;
  document.body.appendChild(dialogue);

  const visImage = dialogue.querySelector(".vis-image");
  const visCadre = dialogue.querySelector(".vis-cadre");
  const visBadge = dialogue.querySelector(".vis-badge");
  const visNom = dialogue.querySelector(".vis-nom");
  const btnPrec = dialogue.querySelector(".vis-prec");
  const btnSuiv = dialogue.querySelector(".vis-suiv");
  let indexCourant = -1;
  let declencheur = null;

  function afficherDansVisionneuse(id, sens = 0) {
    const carte = parId.get(id);
    if (!carte) return;
    indexCourant = visibles.indexOf(id);
    visImage.src = carte.image;     // image d'origine, non compressée
    visImage.alt = carte.nom;
    visNom.textContent = carte.nom;
    visBadge.textContent = carte.rarete;
    visCadre.className = `vis-cadre rarete-${carte.rarete.toLowerCase()}`;
    const multiple = visibles.length > 1;
    btnPrec.hidden = btnSuiv.hidden = !multiple;
    if (sens && !REDUIT.matches) {
      visCadre.animate([{ opacity: 0, transform: `translateX(${sens * 40}px)` }, { opacity: 1, transform: "none" }],
        { duration: 240, easing: "cubic-bezier(.22,.8,.3,1)" });
    }
    // Précharge les voisines pour une navigation instantanée.
    if (multiple) [-1, 1].forEach(d => {
      const v = parId.get(visibles[(indexCourant + d + visibles.length) % visibles.length]);
      if (v) new Image().src = v.image;
    });
  }

  function naviguer(sens) {
    if (visibles.length < 2 || indexCourant < 0) return;
    const id = visibles[(indexCourant + sens + visibles.length) % visibles.length];
    afficherDansVisionneuse(id, sens);
  }

  function ouvrir(id) {
    if (!ordreObtention.has(id)) return;
    declencheur = document.activeElement;
    if (!visibles.includes(id)) visibles = [id, ...visibles];
    afficherDansVisionneuse(id);
    if (!dialogue.open) dialogue.showModal();
  }

  function fermer() {
    if (!dialogue.open || dialogue.classList.contains("ferme")) return;
    if (REDUIT.matches) { dialogue.close(); return; }
    dialogue.classList.add("ferme");
    dialogue.addEventListener("animationend", () => { dialogue.classList.remove("ferme"); dialogue.close(); }, { once: true });
  }

  conteneur.addEventListener("click", e => {
    const el = e.target.closest("button.carte-innovation");
    if (el) ouvrir(el.dataset.id);
  });
  dialogue.addEventListener("click", e => {
    if (e.target === dialogue || e.target.classList.contains("vis-fermer")) fermer();
    else if (e.target.closest(".vis-prec")) naviguer(-1);
    else if (e.target.closest(".vis-suiv")) naviguer(1);
    else if (e.target.closest(".vis-image") === null && e.target.closest(".vis-cadre") === null && e.target.closest(".vis-nav") === null) fermer();
  });
  dialogue.addEventListener("cancel", e => { e.preventDefault(); fermer(); });
  dialogue.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { e.preventDefault(); naviguer(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); naviguer(1); }
  });
  dialogue.addEventListener("close", () => {
    visImage.removeAttribute("src");
    if (declencheur && declencheur.isConnected) declencheur.focus({ preventScroll: true });
  });

  // Balayage tactile gauche / droite
  let departX = null;
  dialogue.addEventListener("pointerdown", e => { if (e.pointerType === "touch") departX = e.clientX; });
  dialogue.addEventListener("pointerup", e => {
    if (departX === null) return;
    const dx = e.clientX - departX;
    departX = null;
    if (Math.abs(dx) > 60) naviguer(dx < 0 ? 1 : -1);
  });

  // ---------- Démarrage ----------
  syncControles();
  document.addEventListener("tigres:maj", rendre);
  rendre();

  window.TigresGalerie = { ouvrir };
})();
