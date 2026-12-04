LES TIGRES — version avec collection complète

LANCEMENT
- Décompresser le ZIP.
- Ouvrir index.html (ou classique.html).
- Le site conserve la présentation d'origine.
- Le bouton de Blackjack sur la page d'accueil débloque la table et la Commune 9 à la première utilisation.
- La page bj.html refuse l'accès direct : il faut passer par le bouton du site.

COLLECTION
- 18 Communes, 8 Rares, 4 Légendaires, 1 Spéciale.
- Les 31 images sont rangées dans cartes/.
- Les images restent séparées du code et les cartes verrouillées affichent un dos.
- Aucun doublon.
- La spéciale Les Tigres est attribuée lorsque les 30 cartes normales sont obtenues.

BLACKJACK
- Première victoire : Commune 9 (Table de blackjack électronique).
- Ensuite, une victoire donne : Commune 10, 17 ou 18, Rare 8, Légendaire 1 ou 3.
- Probabilités fixes : Commune 70 %, Rare 25 %, Légendaire 5 %.
- Pas de doublon : si la rareté tirée est entièrement débloquée, le message
  « Tu as débloqué toutes les cartes <rareté> ! » s'affiche (aucune nouvelle carte).
- Cas particuliers (réglables en haut de collection.js) :
  1. Blackjack d'office (as + 10/tête) gagnant : 75 % Rare / 25 % Légendaire.
  2. Toutes les 5 victoires d'affilée : une Légendaire à la place de la carte normale.
  3. Toutes les 50 victoires (pas forcément d'affilée) : une Légendaire à la place.
  Les cas 2 et 3 ont priorité sur le cas 1. Une défaite remet la série à zéro ;
  une égalité ne la casse pas.

ROULETTE (roulette.html, accessible via le bouton « Jouer à la Roulette »)
- Première partie : tombe toujours sur une Commune et offre la Commune 12.
- Ensuite : 70 % Commune (10, 17, 18), 20 % Rare (8), 5 % Légendaire (1, 3), 5 % case « Rien ».
- Les 5 % restants (70+20+5 = 95) sont une case « Rien » : réglable dans collection.js (POIDS_ROULETTE).
- Même lot de cartes que le Blackjack, aucun doublon. La Spéciale tombe avec les 30 autres cartes.

COLLECTION (galerie.js)
- Tri : ordre de la collection, date d'obtention (récentes / anciennes), rareté (plus rare -> moins rare et inverse), A->Z / Z->A.
- Filtres : une ou plusieurs raretés, masquer les cartes verrouillées. Le choix est mémorisé.
- Clic sur une carte obtenue : version grande (image d'origine), flèches / balayage pour naviguer, Échap pour fermer.

CODES (zone « Entre un code » de la page d'accueil)
- 22 codes, chacun débloque une carte précise (table CODES_CARTES en haut de main.js).
- 15 Communes/Rares/Légendaires du labyrinthe + 7 codes du jeu en D.
- Code déjà utilisé : « Cette carte est déjà débloquée. » (aucun doublon).
- Codes + Blackjack + Roulette couvrent les 30 cartes normales : la Spéciale est atteignable.

AUTRES JEUX
Les futurs jeux pourront utiliser l'API commune :
window.TigresProgression.obtenirCarteAleatoire("roue")
window.TigresProgression.obtenirCarteAleatoire("machine-a-sous")

SAUVEGARDE
Cette version de démonstration utilise localStorage dans le navigateur. Les données ne sont pas synchronisées entre appareils et ne sont pas protégées contre la modification par l'utilisateur. Un serveur et une base de données seront nécessaires pour une version publique avec comptes.
