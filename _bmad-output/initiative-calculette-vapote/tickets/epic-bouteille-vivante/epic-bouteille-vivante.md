---
type: epic
title: "Bouteille vivante"
parent: initiative-calculette-vapote
covers: [CAP-2]
okrs: [OKR-1]
invariants: [INV-3]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: ["_bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html"]
after: []
refined: true
risk: low
---

# Bouteille vivante

## Description

E04 du PRD. Cet epic livre un effet de liquide animé, posé sur les repères de versement. La maquette validée par Tarek montre le rendu attendu.

## Outcome

La bouteille animée tourne sur le téléphone de Tarek, et les repères restent lisibles.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Bouteilles sans tâtonner :** part des bouteilles préparées avec l'appli sans modifier le volume à la main | Aucune | Toutes sauf une sur trois mois | Toutes sur trois mois | Toutes sur un an | Tarek compte pour E01, puis l'historique | E01, E04 |

## Invariants

- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.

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
- **E04-REQ-21 — Pencher au doigt:** QUAND Tarek fait glisser la bouteille sur le côté, au doigt ou à la souris, l'appli doit pencher la bouteille, de 30° au plus.
- **E04-REQ-22 — Surface horizontale:** TANT QUE la bouteille penche, l'appli doit ramener la surface du liquide à l'horizontale.
- **E04-REQ-23 — Relâcher:** QUAND Tarek lâche la bouteille, l'appli doit la redresser avec un ballottement du liquide.
- **E04-REQ-24 — Incliner le téléphone:** QUAND Tarek incline son téléphone sur le côté, l'appli doit garder la surface du liquide horizontale par rapport au sol, jusqu'à 30° d'inclinaison.
- **E04-REQ-25 — Secouer le téléphone:** QUAND l'accélération du téléphone, sans la pesanteur, dépasse 15 m/s², l'appli doit remuer le liquide avec des bulles.
- **E04-REQ-26 — Couches dans l'ordre:** TANT QUE le liquide remue, l'appli doit garder les couches dans l'ordre de versement.
- **E04-REQ-27 (OKR-1) — Téléphone tenu penché:** QUAND l'inclinaison du téléphone varie de moins de 3° pendant 2 secondes, l'appli doit ramener le liquide aux niveaux calculés, quelle que soit cette inclinaison.
- **E04-REQ-28 — Sans capteur:** SI l'appareil ne donne pas son inclinaison, ALORS l'appli doit garder les autres effets sans afficher d'erreur.
- **E04-REQ-29 — Défilement:** QUAND Tarek fait glisser son doigt de haut en bas sur la bouteille, l'appli doit faire défiler la page.
- **E04-REQ-30 — Arôme ajouté:** QUAND Tarek ajoute un arôme à une recette affichée, l'appli doit faire grandir sa couche depuis zéro, à sa place dans l'ordre de versement.
- **E04-REQ-31 — Plus de recette:** SI la recette devient impossible ou incomplète, ALORS l'appli doit vider la bouteille.
- **E04-REQ-32 — Recette revenue:** QUAND une recette revient après une bouteille vidée, l'appli doit faire monter le liquide aux niveaux calculés, sans nouveau versement.
- **E04-REQ-33 — Bouteille trop petite:** SI le volume total dépasse la taille de la bouteille, ALORS l'appli doit arrêter le liquide et les traits au niveau de cette taille.
- **E04-REQ-34 — Ingrédient absent:** SI le volume d'un ingrédient s'affiche à 0,0 mL, ALORS l'appli ne doit dessiner ni filet, ni couche, ni trait pour lui.
- **E04-REQ-35 — Avant l'effet:** TANT QUE l'effet n'est pas prêt, l'appli doit afficher la bouteille vide et fermée.
- **E04-REQ-36 — Effet trop lent:** SI l'effet n'est pas prêt 2 secondes après l'affichage de la page, ALORS l'appli doit afficher le dessin de secours jusqu'à la prochaine ouverture.
- **E04-REQ-37 — Beaucoup d'arômes:** SI la liste « Où s'arrêter » est plus haute que la bouteille, ALORS l'appli doit agrandir le cadre sans superposer les textes.
- **E04-REQ-38 — Textes lisibles:** TANT QUE la bouteille penche, l'appli doit garder lisibles les textes de la liste « Où s'arrêter ».
- **E04-REQ-39 — Main qui tremble:** SI l'inclinaison du téléphone varie de moins de 3°, ALORS l'appli ne doit pas compter ce mouvement comme un geste.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | La bouteille se remplit comme en vrai | E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-30, E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-36, E04-REQ-37 | INV-3 | OKR-1 |
| **S2** | Le liquide suit mes gestes | E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-38, E04-REQ-39 | INV-3 | OKR-1 |

## Done when

- La bouteille animée tourne sur le Galaxy S25 Ultra de Tarek, et Tarek y lit chaque repère (OKR-1).
- La même recette se calcule réseau coupé, une fois la page ouverte (INV-3).

## Boundaries

- Non-goal: ce que livrent les autres epics de l'initiative.
- Non-goal: une simulation physique du fluide.
- Non-goal: l'inclinaison sur iPhone, qui demande une autorisation.
- Non-goal: le son et les vibrations.
- Non-goal: les boutons « Verser » et « Secouer » de la maquette, qui servaient à l'essayer.
- Le tableau des poids ne change pas.

## References

- parent — _bmad-output/initiative-calculette-vapote/initiative-calculette-vapote.md, section Capabilities
- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md, section Epic map
- design — _bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html

## Notes

- Decision: 2026-12-24, Tarek veut « tous les effets possibles pour le rendre realiste ».
- Decision: 2026-12-24, les couches peuvent se fondre un peu, « tant quon voit les dosages ».
- Decision: 2026-12-24, le mouvement dure seulement quelques secondes.
- Decision: 2026-12-24, sans l'effet, la bouteille garde au moins le même style.
- Decision: 2026-12-24, le téléphone de référence est un Galaxy S25 Ultra.
- Decision: 2026-12-24, Tarek valide la maquette, avec le liquide qui coule refait à sa demande.
- Decision: 2026-12-24, Tarek valide les deux stories et les choix qui suivent.
- Decision: 2026-12-24, l'effet reprend le dessin WebGL 2 de la maquette, sans TypeGPU. Son mode de secours WebGL 2 est encore expérimental, et la maquette n'en a pas besoin. Cela répond à la question OQ-3 du PRD.
- Decision: 2026-12-24, « même style » veut dire que la bouteille de secours reprend le verre, le bouchon et les couleurs de la maquette, sans mouvement.
- Decision: 2026-12-24, la bouteille se verse à l'ouverture de la page. Ensuite, un changement de recette déplace le liquide, pour ne pas rejouer 7 secondes à chaque chiffre tapé.
- Decision: 2026-12-24, chaque ligne de la liste montre aussi son volume en mL, comme dans la maquette.
- Decision: 2026-12-24, une recette impossible vide la bouteille, comme aujourd'hui, et une bouteille trop petite se remplit jusqu'à sa taille.
- Decision: 2026-12-24, les seuils proposés par Sofia servent de départ, à régler lors de l'essai sur le téléphone : niveau à 2 % près, fondu de 4 %, versement de 8 secondes, calme après 5 secondes, 30 images par seconde, 3° pour une main qui tremble, 30° d'inclinaison et 15 m/s² pour une secousse.
