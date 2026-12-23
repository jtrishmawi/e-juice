---
title: "Le volume part de mon booster"
ticket: 1
status: built
interactive: true
review: "medium"
baseline_revision: "2e274e67905e8a64f7d483b13d9916f6ad0856d7"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (32 tests) et `pnpm build` passent. Les cas marqués « navigateur » ont aussi été essayés sur `pnpm dev`.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E01-REQ-01 | `src/models/Recipe.ts`, `proposeVolume` | `Recipe.test.ts` « uses the whole booster up » ; navigateur, 375 px | 66,7 mL à 3 mg/mL |
| E01-REQ-02 | `src/components/calculator.tsx`, `DEFAULT_VALUES` | `calculator.test.tsx` « proposes the volume of one booster » | 1 booster à l'ouverture |
| E01-REQ-03 | `src/models/Recipe.ts`, `proposeVolume` | « fills the bottle without nicotine » ; navigateur | 75 mL, puis 100 mL avec la bouteille de 100 mL |
| E01-REQ-04 | `src/models/Recipe.ts`, `getSteps` | « fills the bottle without nicotine », « ignores the boosters without nicotine » | Arôme et base seulement |
| E01-REQ-05 | `src/components/bottle-size-field.tsx` | « keeps an added bottle size after a reload » | La taille choisie est utilisée |
| E01-REQ-06 | `src/hooks/use-bottle-sizes.ts` | « keeps an added bottle size after a reload » ; navigateur, page rechargée | `[75,100]` conservé |
| E01-REQ-07 | `src/components/recipe-card.tsx`, `getWarnings` | « warns when the bottle is too small » ; navigateur | Alerte avec 133,3 mL et 75 mL |
| E01-REQ-08 | `src/models/Recipe.ts` | « replaces an impossible recipe with the reason » | Alerte à 90 %, aucun tableau |
| E01-REQ-09 | `src/models/Recipe.ts` | « replaces an impossible recipe with the reason » ; navigateur | Erreur à 25 mg/mL, aucun tableau |
| E01-REQ-10 | `src/components/recipe-card.tsx` | « lists the ingredients in pouring order with their weights » ; navigateur | 9,3 / 10,0 / 47,3 mL et 10,7 / 11,4 / 54,1 g |
| E01-REQ-11 | `src/models/Recipe.ts`, `getSteps` | Même test ; navigateur | 10,7 / 22,1 / 76,2 g |
| E01-REQ-17 | `src/components/calculator.tsx`, champ « Volume total » | « prepares less liquid when the volume is lowered » ; navigateur | À 50 mL : 7,0 / 7,5 / 35,5 mL |
| E01-REQ-18 | `src/models/Recipe.ts`, `missingBooster` | « warns when a larger volume needs more booster » | Il manque 1,3 mL à 75 mL |
| INV-1 | `src/models/Boost.ts` | « never exceeds the requested nicotine » | Tenu de 1 à 20 mg/mL |
| INV-3 | Aucun appel réseau dans le calcul | Lecture du code | NOT VERIFIED réseau coupé dans le navigateur |
| OKR-1 | Volume proposé sans saisie | Compté par Tarek | NOT VERIFIED, se mesure sur trois mois |

## Choix faits

- Ruling: le volume tapé est gardé quand l'arôme change, et remplacé par le volume proposé quand le taux, les boosters ou leur concentration changent. E01-REQ-01 recalcule le volume à la saisie du taux.
- Ruling: les modèles gardent les valeurs exactes et l'affichage arrondit au dixième. Un arrondi au mL ne permet pas les dixièmes demandés.
- Ruling: une taille de bouteille ajoutée ne peut pas être supprimée, car la story ne le demande pas.

## Review

- Niveau : medium, un relecteur indépendant, plus un contrôle d'accessibilité des formulaires.
- Corrigé : zéro booster bloquait une recette sans nicotine ; une valeur avancée invalide bloquait la recette en mode simple. Les deux ont un test qui échouait avant la correction.
- Corrigé (accessibilité) : erreurs et volume annoncés, tableau et sections mobiles nommés, arôme sans nom, champ booster stable.
- Écarté : passer la validation à `onTouched`. L'erreur aide pendant la saisie et disparaît dès que la valeur est bonne.
- Non traité : le contraste des bordures du thème, antérieur à cette story. Aucun essai avec un lecteur d'écran.
