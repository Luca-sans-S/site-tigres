(() => {
  const STORAGE_KEY = "tigres-progression-v4";

  // true : la collection repart de 0 à chaque nouvelle ouverture du site (nouvel onglet/session).
  // La progression est conservée quand on navigue entre les pages du site.
  // Mettre false pour garder la progression d'une visite à l'autre.
  const RESET_A_L_OUVERTURE = true;
  try {
    if (RESET_A_L_OUVERTURE && !sessionStorage.getItem("tigres-session")) {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.setItem("tigres-session", "1");
    }
  } catch { /* stockage indisponible : on ignore */ }

  const nomsCommunes = {
    1: "Saut depuis la stratosphère",
    2: "Lunettes traductrices",
    3: "Casque de réalité virtuelle",
    4: "Générateur de cookies Crous",
    5: "Bio-imprimante d'organes",
    6: "Carte AWS",
    7: "TikTok",
    8: "Steak végétal",
    9: "Table de blackjack électronique",
    10: "Déviation astéroïde",
    11: "Aspirateur autonome",
    12: "Roue de la fortune Super Spin",
    13: "Paiement sans contact",
    14: "Premier iPhone",
    15: "Discours de Mélenchon avec hologramme",
    16: "Gagnant CAN 2025 après CDM 2026",
    17: "Frigo connecté",
    18: "GTA VI"
  };
  const nomsRares = {
    1: "Première photographie d'un trou noir",
    2: "Forêt de corail bionique",
    3: "Cargo à voiles solaires",
    4: "Chaussures autolaçantes",
    5: "Voiture volante",
    6: "Smartphone pliable",
    7: "Lancement de ChatGPT",
    8: "VAR"
  };
  const nomsLegendaires = {
    1: "La Nuit de l'Info",
    2: "Skibidi Toilet",
    3: "Général Mbappé",
    4: "Pangolin comestible"
  };

  const cartes = [
    ...Object.entries(nomsCommunes).map(([n, nom]) => ({
      id: `commune${n}`, numero: Number(n), nom, rarete: "Commune",
      image: `cartes/commune${n}.webp`
    })),
    ...Object.entries(nomsRares).map(([n, nom]) => ({
      id: `rare${n}`, numero: Number(n), nom, rarete: "Rare",
      image: `cartes/rare${n}.webp`
    })),
    ...Object.entries(nomsLegendaires).map(([n, nom]) => ({
      id: `legendaire${n}`, numero: Number(n), nom, rarete: "Légendaire",
      image: `cartes/legendaire${n}.webp`
    }))
  ];

  const CARTE_SPECIALE = {
    id: "speciale", numero: 1, nom: "Les Tigres", rarete: "Spéciale",
    image: "cartes/speciale.webp"
  };

  // Après la première victoire, le Blackjack ne peut attribuer que ces six cartes.
  // (Commune 9 est offerte à part, lors de la toute première victoire.)
  // La roulette partage exactement le même lot de cartes (la Commune 12 est offerte à part,
  // lors de la toute première partie).
  const CARTES_BLACKJACK = [
    "commune10", "commune17", "commune18", "rare8", "legendaire1", "legendaire3"
  ];
  const CARTES_ROULETTE = CARTES_BLACKJACK;

  // Probabilités classiques exprimées en poids. Les raretés épuisées sont redistribuées.
  const POIDS_BASE = { Commune: 70, Rare: 25, "Légendaire": 5 };

  // Roulette : 70 % Commune, 20 % Rare, 5 % Légendaire. Les 5 % restants = case « Rien ».
  // Pour changer : modifier ces poids (la roue visuelle se recalcule toute seule, 1 case = 5 %).
  const POIDS_ROULETTE = { Commune: 70, Rare: 20, "Légendaire": 5, Rien: 5 };

  // Cas particuliers du Blackjack (les probabilités de base ne bougent pas en dehors).
  const POIDS_BLACKJACK_NATUREL = { Rare: 75, "Légendaire": 25 }; // as + 10/tête d'office
  const SERIE_LEGENDAIRE = 5;       // toutes les 5 victoires d'affilée
  const VICTOIRES_LEGENDAIRE = 50;  // toutes les 50 victoires (pas forcément d'affilée)

  const etatInitial = {
    cartesObtenues: [],
    tables: [],
    premiereEntreeBlackjack: false,
    premiereVictoireBlackjack: false,
    premierePartieRoulette: false,
    stats: {
      blackjack: {
        parties: 0, victoires: 0, defaites: 0, egalites: 0,
        serieActuelle: 0, meilleureSerie: 0, blackjacksNaturels: 0
      },
      roulette: { parties: 0, communes: 0, rares: 0, legendaires: 0, rien: 0 }
    }
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function chargerEtat() {
    try {
      const sauvegarde = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!sauvegarde || !Array.isArray(sauvegarde.cartesObtenues)) return clone(etatInitial);
      return {
        ...clone(etatInitial),
        ...sauvegarde,
        cartesObtenues: [...new Set(sauvegarde.cartesObtenues)],
        tables: Array.isArray(sauvegarde.tables) ? sauvegarde.tables : [],
        stats: {
          blackjack: { ...etatInitial.stats.blackjack, ...(sauvegarde.stats?.blackjack || {}) },
          roulette: { ...etatInitial.stats.roulette, ...(sauvegarde.stats?.roulette || {}) }
        }
      };
    } catch { return clone(etatInitial); }
  }

  let etat = chargerEtat();

  function sauvegarder() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(etat)); } catch { /* stockage plein ou bloqué */ }
    afficherProgression();
  }

  function possede(id) { return etat.cartesObtenues.includes(id); }
  function restantes(pool = cartes) { return pool.filter(c => !possede(c.id)); }

  function ajouterCarte(carte, source) {
    if (!carte || possede(carte.id)) return { ok: false, message: "Cette carte est déjà débloquée." };
    etat.cartesObtenues.push(carte.id);
    let message = `Nouvelle carte ${carte.rarete.toLowerCase()} : ${carte.nom} !`;
    if (cartes.every(c => possede(c.id)) && !possede(CARTE_SPECIALE.id)) {
      etat.cartesObtenues.push(CARTE_SPECIALE.id);
      message += " Collection des 30 cartes terminée : la carte spéciale Les Tigres est débloquée !";
    }
    sauvegarder();
    return { ok: true, carte, source, message };
  }

  function poidsActuels() { return { ...POIDS_BASE }; }

  function tirerRarete(pool, poids) {
    const raretes = [...new Set(pool.map(c => c.rarete))];
    const total = raretes.reduce((sum, r) => sum + (poids[r] || 0), 0);
    if (!total) return raretes[0];
    let tirage = Math.random() * total;
    for (const rarete of raretes) {
      tirage -= poids[rarete] || 0;
      if (tirage < 0) return rarete;
    }
    return raretes[raretes.length - 1];
  }

  function obtenirCarteAleatoire(source = "autre jeu") {
    const pool = restantes();
    if (!pool.length) {
      if (!possede(CARTE_SPECIALE.id) && cartes.every(c => possede(c.id))) {
        etat.cartesObtenues.push(CARTE_SPECIALE.id);
        sauvegarder();
        return { ok: true, carte: CARTE_SPECIALE, source, message: "Tu débloques la carte spéciale Les Tigres !" };
      }
      return { ok: false, message: "Tu as déjà toutes les cartes !" };
    }
    const rarete = tirerRarete(pool, POIDS_BASE);
    const candidates = pool.filter(c => c.rarete === rarete);
    return ajouterCarte(candidates[Math.floor(Math.random() * candidates.length)], source);
  }

  function obtenirCarteBlackjack(poids = POIDS_BASE) {
    // Le tirage de rareté suit toujours les poids donnés, même si une rareté est épuisée.
    const poolComplet = cartes.filter(c => CARTES_BLACKJACK.includes(c.id));
    const rarete = tirerRarete(poolComplet, poids);
    return donnerCarteBlackjack(rarete, poolComplet);
  }

  function donnerCarteBlackjack(rarete, poolComplet = cartes.filter(c => CARTES_BLACKJACK.includes(c.id)), source = "blackjack") {
    const candidates = restantes(poolComplet.filter(c => c.rarete === rarete));
    if (!candidates.length) {
      sauvegarder();
      const libelle = rarete === "Légendaire" ? "légendaires" : rarete === "Rare" ? "rares" : "communes";
      return { ok: false, message: `Tu as débloqué toutes les cartes ${libelle} !` };
    }
    return ajouterCarte(candidates[Math.floor(Math.random() * candidates.length)], source);
  }

  // Débloque une carte précise (codes du parcours). Pas de doublon : message si déjà obtenue.
  function debloquerCarte(id, source = "code") {
    const carte = [...cartes, CARTE_SPECIALE].find(c => c.id === id);
    if (!carte) return { ok: false, message: "Carte inconnue." };
    return ajouterCarte(carte, source);
  }

  function debuterBlackjack() {
    if (!etat.tables.includes("blackjack")) {
      etat.tables.push("blackjack");
      sauvegarder();
    }
    return { ok: true, message: "Bonne partie !" };
  }

  function recompenseVictoireBlackjack(blackjackNaturel) {
    const s = etat.stats.blackjack;
    if (!etat.premiereVictoireBlackjack) {
      etat.premiereVictoireBlackjack = true;
      const commune9 = cartes.find(c => c.id === "commune9");
      if (commune9 && !possede("commune9")) {
        const r = ajouterCarte(commune9, "première victoire au Blackjack");
        if (r.ok) r.message = "Première victoire ! Commune 9 : Table de blackjack électronique débloquée.";
        return r;
      }
    }
    // Une légendaire remplace la carte normale de la victoire.
    if (s.serieActuelle % SERIE_LEGENDAIRE === 0 || s.victoires % VICTOIRES_LEGENDAIRE === 0) {
      return donnerCarteBlackjack("Légendaire");
    }
    // Blackjack d'office : rare ou mieux (75 % rare / 25 % légendaire).
    if (blackjackNaturel) return obtenirCarteBlackjack(POIDS_BLACKJACK_NATUREL);
    return obtenirCarteBlackjack();
  }

  function enregistrerResultatBlackjack(resultat, blackjackNaturel = false) {
    const s = etat.stats.blackjack;
    let recompense = null;
    s.parties += 1;
    if (resultat === "victoire") {
      s.victoires += 1;
      s.serieActuelle += 1;
      s.meilleureSerie = Math.max(s.meilleureSerie, s.serieActuelle);
      if (blackjackNaturel) s.blackjacksNaturels += 1;
      recompense = recompenseVictoireBlackjack(blackjackNaturel);
    } else if (resultat === "defaite") {
      s.defaites += 1;
      s.serieActuelle = 0;
    } else if (resultat === "egalite") {
      s.egalites += 1;
    }
    // Sauvegarde + mise à jour des compteurs après CHAQUE main, même sans nouvelle carte.
    sauvegarder();
    return recompense;
  }

  function reinitialiserCollection() {
    etat = clone(etatInitial);
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    sauvegarder();
    const res = document.getElementById("bj-resultat");
    if (res) res.textContent = "";
  }

  function toutDebloquer() {
    etat.cartesObtenues = [...cartes, CARTE_SPECIALE].map(c => c.id);
    sauvegarder();
  }

  function afficherProgression() {
    // La grille de cartes (tri, filtres, agrandissement) est gérée par galerie.js.
    document.dispatchEvent(new CustomEvent("tigres:maj"));

    const table = document.getElementById("table-blackjack-status");
    if (table) table.textContent = "Débloquée";
    const tableRoue = document.getElementById("table-roulette-status");
    if (tableRoue) tableRoue.textContent = "Débloquée";
    const s = etat.stats.blackjack;
    const r = etat.stats.roulette;
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    set("stat-bj-parties", s.parties);
    set("stat-bj-victoires", s.victoires);
    set("stat-bj-defaites", s.defaites);
    set("stat-bj-egalites", s.egalites);
    set("stat-bj-serie", s.serieActuelle);
    set("stat-bj-record", s.meilleureSerie);
    set("stat-bj-naturels", s.blackjacksNaturels);
    set("stat-roue-parties", r.parties);
    set("stat-roue-communes", r.communes);
    set("stat-roue-rares", r.rares);
    set("stat-roue-legendaires", r.legendaires);
    set("stat-roue-rien", r.rien);
    const progSerie = s.serieActuelle === 0 ? 0 : ((s.serieActuelle - 1) % SERIE_LEGENDAIRE) + 1;
    const progVictoires = s.victoires === 0 ? 0 : ((s.victoires - 1) % VICTOIRES_LEGENDAIRE) + 1;
    set("quete-serie", `${progSerie}/${SERIE_LEGENDAIRE} victoires consécutives`);
    set("quete-victoires", `${progVictoires}/${VICTOIRES_LEGENDAIRE} victoires cumulées`);
    const bouton = document.getElementById("btn-blackjack-site");
    if (bouton) bouton.textContent = "Jouer au Blackjack";
    const boutonRoue = document.getElementById("btn-roulette-site");
    if (boutonRoue) boutonRoue.textContent = "Jouer à la Roulette";
  }

  // ---------- Roulette ----------
  function debuterRoulette() {
    if (!etat.tables.includes("roulette")) {
      etat.tables.push("roulette");
      sauvegarder();
    }
    return { ok: true, message: "Bonne chance !" };
  }

  // Étape 1 : décide du résultat AVANT l'animation (rien n'est encore enregistré).
  // La toute première partie tombe toujours sur une Commune (la Commune 12 est offerte).
  function tirerRoulette() {
    if (!etat.premierePartieRoulette && !possede("commune12")) {
      return { rarete: "Commune", premiere: true };
    }
    const types = Object.keys(POIDS_ROULETTE);
    const total = types.reduce((t, k) => t + POIDS_ROULETTE[k], 0);
    let tirage = Math.random() * total;
    for (const k of types) {
      tirage -= POIDS_ROULETTE[k];
      if (tirage < 0) return { rarete: k, premiere: false };
    }
    return { rarete: types[types.length - 1], premiere: false };
  }

  // Étape 2 : une fois la roue arrêtée, on enregistre et on attribue la carte.
  function terminerRoulette(tirage) {
    const r = etat.stats.roulette;
    let resultat;
    r.parties += 1;
    if (tirage.rarete === "Rien") r.rien += 1;
    else if (tirage.rarete === "Commune") r.communes += 1;
    else if (tirage.rarete === "Rare") r.rares += 1;
    else r.legendaires += 1;

    if (!etat.premierePartieRoulette) {
      etat.premierePartieRoulette = true;
      const c12 = cartes.find(c => c.id === "commune12");
      if (tirage.premiere && c12 && !possede("commune12")) {
        resultat = ajouterCarte(c12, "première partie à la Roulette");
        if (resultat.ok) resultat.message = "Première partie ! Commune 12 : Roue de la fortune Super Spin débloquée.";
        return resultat;
      }
    }
    if (tirage.rarete === "Rien") {
      sauvegarder();
      return { ok: false, rien: true, message: "Rien cette fois... retente ta chance !" };
    }
    const pool = cartes.filter(c => CARTES_ROULETTE.includes(c.id));
    return donnerCarteBlackjack(tirage.rarete, pool, "roulette");
  }

  // API commune pour les autres jeux : roue, machine à sous, parcours, etc.
  window.TigresProgression = {
    obtenirCarteAleatoire,
    debloquerCarte,
    debuterBlackjack,
    enregistrerResultatBlackjack,
    debuterRoulette,
    tirerRoulette,
    terminerRoulette,
    getCartes: () => [...cartes, CARTE_SPECIALE],
    getObtenues: () => [...etat.cartesObtenues],
    poidsRoulette: { ...POIDS_ROULETTE },
    reinitialiserCollection,
    toutDebloquer,
    afficher: afficherProgression,
    getEtat: () => clone(etat)
  };

  function brancherReset() {
    const btn = document.getElementById("btn-reinitialiser");
    if (btn) btn.addEventListener("click", () => {
      if (confirm("Réinitialiser toute ta collection et tes statistiques ? Cette action est définitive.")) {
        reinitialiserCollection();
      }
    });
  }
  brancherReset();
  afficherProgression();
})();
