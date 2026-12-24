---
title: "La bouteille se remplit comme en vrai"
ticket: 1
status: done
interactive: true
review: "medium"
baseline_revision: "876c3467d6ec562bdc5abe0719df42c7d367c66d"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (273 tests) et `pnpm build` passent. Les cas « navigateur » ont été essayés sur le serveur de développement, dans le navigateur intégré de l'ordinateur, surtout avant les corrections de la relecture. Après elles, le versement, un changement en plein versement et le calcul sans serveur ont été réessayés.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E04-REQ-01 | `src/components/bottle.tsx` | « draws a mark every 10 mL of the chosen bottle » ; navigateur | Graduations devant le liquide, nombres à gauche du verre |
| E04-REQ-02 | `bottle/geometry.ts`, `bottle/shader.ts` | Pixels lus dans l'image, au centre, 75 mL | 9,5 et 19,0 mL pour 9,3 et 19,3 ; surface à 66,4 pour 66,7 |
| E04-REQ-03 | `bottle/use-label-layout.ts` | « links each level to its mark, in the color of its layer » ; navigateur à 375 px | Cinq traits aux bonnes hauteurs, textes séparés |
| E04-REQ-04 | `liquid` (`bottle/shader.ts`) | Pixels lus dans l'image, 75 mL | Fondu de 2,4 à 3,2 mL selon l'endroit, mesuré de 3 à 97 % du changement de couleur |
| E04-REQ-05 | `bottle.tsx` | « links each level to its mark, in the color of its layer » | Mêmes couleurs |
| E04-REQ-06 | `bottle/shader.ts` | Navigateur, à côté de la maquette | Même aspect, en clair et en sombre |
| E04-REQ-07 | `bottle/motion.ts` | « pours the ingredients one after the other, with the cap off » ; navigateur | Arôme, booster, base |
| E04-REQ-08 | `bottle/motion.ts` | Même test ; navigateur | Bouchon retiré |
| E04-REQ-09 | `bottle/motion.ts` | Même test ; navigateur | Bouchon remis |
| E04-REQ-10 | `stream` (`bottle/shader.ts`) | Navigateur | Goutte, filet qui s'affine et gouttes de fin visibles |
| E04-REQ-11 | `bottle/shader.ts` | Navigateur | Surface remuée, gouttelettes et bulles visibles |
| E04-REQ-12 | `bottle/motion.ts` | « raises the level only while the liquid reaches the surface » | Niveau fixe tant que le liquide tombe |
| E04-REQ-13 | `bottle/motion.ts` | « pours %i ingredients in 8 seconds… », « keeps the time of the pour… » | 8 s au plus, de 1 à 24 ingrédients, dès 5 images par seconde |
| E04-REQ-14 | `bottle/motion.ts` | « slides to a new recipe… », « slides from what is already poured… » ; navigateur | Le liquide glisse, sans filet |
| E04-REQ-15 | `bottle/motion.ts` | « …then stops within 5 » ; images comptées dans le navigateur | Plus aucune image au repos |
| E04-REQ-16 | `bottle/renderer.ts` | Environ 60 images par seconde sur l'ordinateur | Validé par Tarek sur son Galaxy S25 Ultra le 24/12/2026, sans mesure |
| E04-REQ-17 | `bottle.tsx`, `bottle/still-bottle.tsx` | « does not move when the device asks for less motion » | Immobile et pleine ; réglage réel de l'appareil NOT VERIFIED |
| E04-REQ-18 | `bottle/renderer.ts`, `bottle/still-bottle.tsx` | `renderer.test.ts` ; navigateur, contexte retiré au repos | Même bouteille, immobile |
| E04-REQ-19 | `bottle/use-bottle-animation.ts` | « shows the recipe and an empty bottle until the animation is ready » | Liste affichée tout de suite |
| E04-REQ-20 | `bottle/use-bottle-animation.ts` | « draws nothing once at rest, or while it is hidden » ; images comptées dans le navigateur | 0 image sur l'autre onglet et après défilement, puis reprise |
| E04-REQ-30 | `bottle/motion.ts` | « grows a new flavor from nothing, in its place » | Couche ajoutée avant le booster |
| E04-REQ-31 | `bottle/motion.ts` | « empties without a recipe… » ; navigateur | Bouteille vide, « Pas de recette » |
| E04-REQ-32 | `bottle/motion.ts` | « …then fills up without pouring » | Liquide qui remonte sans filet |
| E04-REQ-33 | `bottle.tsx` | « stops at the top of a bottle that is too small » ; navigateur, 30 mL | Liquide et trait arrêtés à 30, alerte affichée |
| E04-REQ-34 | `bottle.tsx` | « does not draw an ingredient of 0,0 mL » | Ni couche ni trait |
| E04-REQ-35 | `bottle/use-bottle-animation.ts` | « shows the recipe and an empty bottle… » | Vide et fermée, puis versement |
| E04-REQ-36 | `bottle/use-bottle-animation.ts` | « stays still when the animation takes more than 2 seconds » | Dessin de secours, même si l'effet arrive ensuite |
| E04-REQ-37 | `bottle/geometry.ts`, `placeLabels` | « never puts a label over another… » ; navigateur, huit arômes à 375 px | Cadre agrandi, textes séparés |
| INV-3 | `calculator.tsx` | Navigateur, serveur arrêté, 10 % puis 20 % | 13,3, 10,0 et 43,3 mL, bouteille à jour |
| OKR-1 | Site déployé | Tarek | Validé par Tarek sur son Galaxy S25 Ultra le 24/12/2026 |

## Choix faits

- Ruling: la limite des couches est abaissée de 0,75 mL sur 75 par rapport à la maquette, et son fondu est resserré. La vue légèrement plongeante la montrait trop haut.
- Ruling: au-delà de 24 couches, la bouteille s'affiche immobile. C'est la limite du dessin.
- Ruling: une couche est reconnue par sa place dans la recette. Retirer le premier arôme fait donc rétrécir la dernière couche d'arôme, ce qui suit les couleurs de la liste.
- Ruling: couper puis remettre les animations pendant la visite rejoue le versement.
- Ruling: les gestes de la maquette, l'inclinaison comprise, ne sont pas repris ici. Ils appartiennent à la story 4.2.

## Review

Niveau `medium`, un relecteur indépendant, toute la modification couverte. Aucun défaut grave. Quatre constats mineurs, tous confirmés et corrigés : versement au-delà de 8 s avec plus de douze ingrédients à 30 images par seconde, traits décalés quand la taille de police du navigateur est agrandie, perte du contexte graphique et arrêt du dessin non testés, hauteur des traits non testée. Aucun constat rejeté.

À savoir : le mouvement automatique dure jusqu'à 9 s environ, sans bouton pour l'arrêter. WCAG 2.2.2 en demande un au-delà de 5 s. Seul le réglage « réduire les animations » de l'appareil l'évite. Les durées viennent de la story.
