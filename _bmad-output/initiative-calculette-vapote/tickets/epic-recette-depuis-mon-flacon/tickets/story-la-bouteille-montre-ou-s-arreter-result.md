---
title: "La bouteille montre où s'arrêter"
ticket: 2
status: built
interactive: true
review: "medium"
baseline_revision: "30260bc6153d126ada5d2a06c8b631510070f483"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (56 tests) et `pnpm build` passent. Les cas marqués « navigateur » ont aussi été essayés sur `pnpm dev`.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E01-REQ-12 | `src/components/bottle.tsx`, `layers` | `calculator.test.tsx` « draws the layers in pouring order, to the scale of the bottle » ; navigateur | De bas en haut : arôme, booster, base |
| E01-REQ-13 | `src/models/graduations.ts`, `getGraduations` | « draws a mark every 10 mL of the chosen bottle » ; navigateur | 7 graduations à 75 mL, de 10 à 70 ; aucune au-dessus de 500 mL (voir Choix faits) |
| E01-REQ-14 | `src/models/graduations.ts`, `describeLevel` | « shows where to stop pouring each ingredient », `graduations.test.ts` ; navigateur | Arôme « juste avant 10 », booster « juste avant 20 » |
| E01-REQ-15 | `src/models/graduations.ts`, `describeLevel` | Mêmes tests ; navigateur | Base « entre 60 et 70 » |
| E01-REQ-16 | `src/components/bottle.tsx`, `src/components/recipe-card.tsx` | Navigateur, 375 px, avec un nom d'arôme de 22 lettres | Page de 375 px, tableau sans défilement |
| INV-3 | Aucun appel réseau dans le calcul | Lecture du code | NOT VERIFIED réseau coupé dans le navigateur |
| OKR-1 | Repères sous les yeux pendant le versement | Compté par Tarek | NOT VERIFIED, se mesure sur trois mois |

## Choix faits

- Ruling: au-dessus de la dernière graduation, le repère est « après 70 » sur une bouteille de 75 mL, car elle n'a pas de graduation 80.
- Ruling: pas de graduations au-dessus de 500 mL, elles se toucheraient. Le texte dit alors « sans repère », comme pour une bouteille de moins de 10 mL.
- Ruling: au-dessus de 150 mL, seules les graduations tous les 50 mL ont un chiffre.
- Ruling: un arôme à 0 % reste dans le tableau, mais n'a ni couche ni repère.

## Review

- Niveau : medium, un relecteur indépendant, accessibilité comprise. Aucun défaut sur les recettes et bouteilles courantes.
- Corrigé : repères qui citaient une graduation absente (très petites ou très grandes bouteilles), nom d'arôme long qui faisait défiler le tableau, graduations dessinées 1 px trop haut, liste non numérotée, titre au-dessus d'une liste vide. Les couleurs et les chiffres des graduations ont maintenant un test.
- Non traité : aucun essai avec un lecteur d'écran ni sur un vrai téléphone.
