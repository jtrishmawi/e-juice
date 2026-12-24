---
id: 1
type: story
title: "La bouteille se remplit comme en vrai"
parent: epic-bouteille-vivante
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-30, E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-36, E04-REQ-37]
okrs: [OKR-1]
invariants: [INV-3]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/epic-bouteille-vivante.md", "_bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html"]
after: ["1.2"]
refined: false
hitl: true
risk: medium
---

# La bouteille se remplit comme en vrai

## Description

La bouteille en verre de la maquette remplace le dessin actuel de l'onglet « Recette ».

- **Le versement :** le bouchon s'enlève, puis chaque ingrédient coule dans l'ordre. Le liquide éclabousse, fait des bulles, puis se calme.
- **Les dosages d'abord :** les graduations restent devant le liquide, et un trait relie chaque niveau à son repère. Au repos, chaque couche est au niveau calculé.
- **Le secours :** sans l'effet, ou avec les animations réduites, la même bouteille s'affiche immobile. La recette, elle, s'affiche toujours tout de suite.
- **Le rôle de Tarek :** il juge le rendu et la fluidité sur son Galaxy S25 Ultra, une fois la story en ligne.

## Requirements

- **E04-REQ-01 (OKR-1) — Repères devant le liquide:** L'appli doit dessiner les graduations devant le liquide, avec leurs nombres à côté du verre.
- **E04-REQ-02 (OKR-1) — Niveaux exacts:** QUAND le mouvement s'arrête, l'appli doit montrer la limite de chaque couche au niveau calculé par la recette, avec un écart de 2 % de la taille de la bouteille au plus.
- **E04-REQ-03 (OKR-1) — Trait vers le repère:** L'appli doit relier par un trait le niveau de chaque couche à sa ligne dans la liste « Où s'arrêter », placée de bas en haut comme dans la maquette.
- **E04-REQ-04 — Couches fondues:** L'appli doit fondre à l'écran les couleurs de deux couches voisines sur 4 % de la taille de la bouteille au plus.
- **E04-REQ-05 — Mêmes couleurs que la liste:** L'appli doit donner à chaque couche la couleur de sa ligne dans la liste « Où s'arrêter ».
- **E04-REQ-06 — Aspect de la bouteille:** L'appli doit dessiner la bouteille de la maquette : verre avec reflets, bouchon noir cannelé, liquide translucide dont le bord remonte contre le verre.
- **E04-REQ-07 — Versement:** QUAND la première recette s'affiche, l'appli doit verser les ingrédients un par un, dans l'ordre de versement.
- **E04-REQ-08 — Bouchon:** QUAND le versement commence, l'appli doit retirer le bouchon.
- **E04-REQ-09 — Bouchon remis:** QUAND le versement se termine, l'appli doit remettre le bouchon.
- **E04-REQ-10 — Filet réaliste:** TANT QU'un ingrédient coule, l'appli doit dessiner le filet de la maquette : une goutte ronde en tête, un filet qui s'affine vers le bas, puis trois gouttes à la fin.
- **E04-REQ-11 — Impact:** TANT QUE le filet touche le liquide, l'appli doit dessiner l'impact de la maquette : surface creusée, ronds, gouttelettes et bulles.
- **E04-REQ-12 — Le niveau suit le filet:** TANT QUE le filet touche le liquide, l'appli doit faire monter le niveau.
- **E04-REQ-13 — Durée du versement:** L'appli doit finir le versement en 8 secondes au plus, quel que soit le nombre d'ingrédients.
- **E04-REQ-14 — Changement de recette:** QUAND les niveaux d'une recette affichée ou la taille de la bouteille changent, l'appli doit déplacer le liquide des niveaux affichés vers les nouveaux, sans nouveau versement.
- **E04-REQ-15 — Retour au calme:** QUAND 5 secondes ont passé depuis la fin du versement, le dernier changement de recette ou le dernier geste, l'appli doit avoir arrêté tout mouvement de la bouteille.
- **E04-REQ-16 — Fluidité:** TANT QUE la bouteille bouge, l'appli doit afficher au moins 30 images par seconde sur le téléphone de Tarek.
- **E04-REQ-17 — Animations réduites:** SI l'appareil demande de réduire les animations, ALORS l'appli doit afficher la bouteille immobile, aux niveaux calculés.
- **E04-REQ-18 — Dessin de secours:** SI l'effet ne démarre pas ou s'interrompt, ALORS l'appli doit afficher une bouteille immobile dans le même style, aux niveaux calculés.
- **E04-REQ-19 — Recette d'abord:** L'appli doit afficher la recette sans attendre l'effet.
- **E04-REQ-20 — Bouteille cachée:** TANT QUE la bouteille n'est pas visible (défilement, onglet « Mes arômes », navigateur en arrière-plan), l'appli doit suspendre son animation.
- **E04-REQ-30 — Arôme ajouté:** QUAND Tarek ajoute un arôme à une recette affichée, l'appli doit faire grandir sa couche depuis zéro, à sa place dans l'ordre de versement.
- **E04-REQ-31 — Plus de recette:** SI la recette devient impossible ou incomplète, ALORS l'appli doit vider la bouteille.
- **E04-REQ-32 — Recette revenue:** QUAND une recette revient après une bouteille vidée, l'appli doit faire monter le liquide aux niveaux calculés, sans nouveau versement.
- **E04-REQ-33 — Bouteille trop petite:** SI le volume total dépasse la taille de la bouteille, ALORS l'appli doit arrêter le liquide et les traits au niveau de cette taille.
- **E04-REQ-34 — Ingrédient absent:** SI le volume d'un ingrédient s'affiche à 0,0 mL, ALORS l'appli ne doit dessiner ni filet, ni couche, ni trait pour lui.
- **E04-REQ-35 — Avant l'effet:** TANT QUE l'effet n'est pas prêt, l'appli doit afficher la bouteille vide et fermée.
- **E04-REQ-36 — Effet trop lent:** SI l'effet n'est pas prêt 2 secondes après l'affichage de la page, ALORS l'appli doit afficher le dessin de secours jusqu'à la prochaine ouverture.
- **E04-REQ-37 — Beaucoup d'arômes:** SI la liste « Où s'arrêter » est plus haute que la bouteille, ALORS l'appli doit agrandir le cadre sans superposer les textes.

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome)
- Must not change: le titre « Où s'arrêter », les repères en mots et leur ordre pour un lecteur d'écran, qui ignore le dessin. Chaque ligne montre en plus son volume en mL.
- Must not change: les graduations de toutes les tailles de bouteille, et la bouteille vide avec « Pas de recette ».
- Must not change: l'affichage sans défilement horizontal sur un écran de 375 px, y compris avec plusieurs arômes.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01, E04-REQ-02 | Un arôme à 14 %, 3 mg/mL, 75 mL, au repos | Couches à 9,3, 19,3 et 66,7 mL, graduations visibles sur le liquide | Navigateur, capture d'écran |
| E04-REQ-03, E04-REQ-05 | Remon 7,5 %, Aroe 3 %, Reishi 2 % | Cinq traits de la couleur de leur couche, sans textes superposés à 375 px | Test de l'écran, navigateur |
| E04-REQ-02, E04-REQ-04 | Même recette, au repos, bouteille de 75 mL puis de 500 mL | Limites à 2 % près et fondu de 4 % au plus (1,5 et 3 mL sur 75 mL) | Capture d'écran agrandie |
| E04-REQ-06, E04-REQ-10, E04-REQ-11 | Thèmes clair et sombre : goutte qui tombe, impact, dernières gouttes, repos | Même rendu que la maquette | Captures côte à côte à ces quatre moments |
| E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-12 | Ouverture de la page | Bouchon retiré, ingrédients dans l'ordre, niveau qui monte à l'impact, bouchon remis | Test du déroulé, navigateur |
| E04-REQ-13, E04-REQ-15 | Recettes de cinq et de dix ingrédients | Versement en 8 secondes au plus, plus aucune image dessinée 5 secondes après | Test du déroulé avec une horloge simulée |
| E04-REQ-14 | Le dosage passe de 14 à 10 %, au repos puis pendant le versement | Le liquide glisse vers les nouveaux niveaux, sans repartir de zéro | Test du déroulé, navigateur |
| E04-REQ-16 | Versement sur le Galaxy S25 Ultra | 30 images par seconde ou plus | Outils de Chrome reliés au téléphone, ou jugement de Tarek |
| E04-REQ-17 | Animations réduites | Bouteille immobile, déjà pleine | Navigateur |
| E04-REQ-18 | WebGL 2 absent, puis contexte graphique perdu pendant le versement | Bouteille immobile dans le même style, aux bons niveaux | Test de l'écran, navigateur |
| E04-REQ-19, INV-3 | Effet bloqué, puis réseau coupé une fois la page ouverte | La recette s'affiche et se recalcule | Navigateur |
| E04-REQ-20 | Pendant le versement : défilement, puis onglet « Mes arômes » | Aucune image dessinée, puis reprise au retour | Navigateur |
| E04-REQ-14, E04-REQ-30, E04-REQ-34 | Ajout d'un arôme à 0 %, puis 5 %, puis bouteille de 75 à 100 mL | Rien à 0 %, puis une couche qui grandit à sa place, puis des niveaux qui glissent | Test du déroulé, navigateur |
| E04-REQ-31, E04-REQ-32 | Dosage effacé, puis retapé | Bouteille vide avec « Pas de recette », puis liquide qui remonte sans filet | Test du déroulé, navigateur |
| E04-REQ-33 | 66,7 mL dans une bouteille de 30 mL | Liquide arrêté à 30 mL, traits dans le cadre, alerte toujours affichée | Test de l'écran, navigateur |
| E04-REQ-35, E04-REQ-36 | Effet retardé de 1 seconde, puis de 3 secondes | Bouteille vide puis versement, puis dessin de secours sans versement | Test de l'écran avec une horloge simulée |
| E04-REQ-37 | Huit arômes à 375 px | Textes lisibles et séparés, dans le cadre | Navigateur |

Verify: sur le Galaxy S25 Ultra, Tarek ouvre le site, regarde la bouteille se remplir sans saccade, puis lit chaque repère.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/epic-bouteille-vivante.md, section Requirements
- design — _bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html
