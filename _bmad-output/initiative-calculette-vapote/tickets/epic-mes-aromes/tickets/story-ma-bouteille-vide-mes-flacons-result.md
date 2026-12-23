---
title: "Ma bouteille vide mes flacons"
ticket: 2
status: built
interactive: true
review: "medium"
baseline_revision: "459ef4e1d29a3889a293c2ddb8b599e16dcde913"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (138 tests) et `pnpm build` passent. « Calcul » renvoie à `src/models/Stock.test.ts`, « serveur » à `src/server/api.test.ts` (vraies routes, vraie base temporaire), « écran » à `src/components/vials.test.tsx` (faux serveur). « Navigateur » : essayé sur `pnpm dev`.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E02-REQ-18 | `src/components/flavor-select.tsx`, `calculator.tsx` (`pickFlavor`) | Écran « fills the recipe with a flavor of the list » ; navigateur | Nom, dosage et VG remplis |
| E02-REQ-19 | `src/models/Stock.ts`, `checkStock` | Calcul « says what is missing… » ; écran ; navigateur | « Il manque 3,3 mL de Fraise, Kung Fruits. » pour un reste de 6 mL |
| E02-REQ-20 | `src/models/Stock.ts`, `checkStock` | Calcul « finds nothing missing at the volume it proposes » ; écran ; navigateur (proposition affichée) | 42,8 mL proposés, plus rien ne manque à ce volume |
| E02-REQ-21 | `src/components/bottle-card.tsx`, `buyAgain` | Écran « offers to buy the flavor again » ; navigateur | Flacon plein ajouté, l'alerte disparaît |
| E02-REQ-22 | `src/models/Stock.ts`, `checkStock` | Calcul et écran « offers another flavor that is enough » ; navigateur (proposition affichée) | Citron (7 mL à 10 %) proposé, Pomme (5 mL à 10 %) non |
| E02-REQ-23 | `src/server/bottles.ts`, `confirmBottle` | Serveur « keeps the bottle and takes the flavor… » ; navigateur | 30 mL deviennent 20,67 mL, affichés 20,7 |
| E02-REQ-24 | `src/models/Stock.ts`, `withdraw` | Calcul « uses the emptiest vial up first » ; serveur ; navigateur | 6 et 30 mL deviennent 0 et 26,67 mL |
| E02-REQ-25 | `src/models/Stock.ts`, `withdraw` | Serveur « empties what is not enough… » | 6 mL deviennent 0 |
| E02-REQ-26 | `src/server/bottles.ts`, clé unique | Serveur « counts the same confirmation once » ; écran « sends the same key again… » | Une seule bouteille, un seul retrait |
| E02-REQ-27 | `src/components/bottle-card.tsx`, `confirm` | Écran « does not announce a bottle that the server did not get » ; navigateur, serveur arrêté | Erreur affichée, stock et historique inchangés |
| E02-REQ-28 | `src/server/database.ts`, `src/server/bottles.ts` | Serveur « keeps the bottle… » | Date, volumes proposé et final, nicotine et ingrédients relus |
| E02-REQ-29 | `src/components/bottle-history.tsx` | Serveur « lists the most recent bottle first… » ; navigateur, et `curl` comme deuxième session | Deux bouteilles, la plus récente d'abord |
| E02-REQ-30 | `src/server/bottles.ts`, `cancelBottle` | Serveur « empties what is not enough, and gives back only that » ; navigateur | Le flacon revient à 6 mL |
| E02-REQ-31 | `src/server/bottles.ts`, `cancelBottle` | Écran « cancels a bottle once confirmed » ; navigateur | Bouteille retirée de l'historique |
| E02-REQ-32 | table `withdrawals`, `is_finished` | Serveur « finishes the started vial first, and remembers it » ; navigateur | « flacon fini » sur la bonne bouteille |
| INV-3 | `src/components/calculator.tsx`, stock facultatif | Écran « needs neither the server nor a password… » ; navigateur, serveur arrêté | La recette se recalcule. NOT VERIFIED avec le réseau du téléphone coupé |
| INV-4 | `src/components/bottle-card.tsx` | Écran « only calculates until the bottle is confirmed » | Aucune écriture avant la confirmation |
| INV-5 | `src/server/database.ts`, 2e migration | Serveur « upgrades a database that already holds vials » et redémarrage | Flacons et historique conservés. NOT VERIFIED sur Coolify |

## Choix faits

- Ruling: une bouteille peut être confirmée même s'il manque de l'arôme ; le flacon tombe à 0.
- Ruling: un reste de moins de 0,05 mL, affiché 0, compte comme un flacon fini.
- Ruling: un flacon qui contient de nouveau quelque chose, après une annulation ou une correction du reste, n'est plus noté « fini ».
- Ruling: modifier un flacon sans toucher au reste garde le reste du serveur.
- Ruling: taper le nom à la main détache l'arôme de la liste, et le stock n'est plus touché.
- Ruling: la même recette ne se confirme une deuxième fois qu'après « Préparer la même à nouveau ».

## Review

- Niveau : medium, un relecteur indépendant, sécurité et accessibilité comprises. Aucun défaut de sécurité.
- Corrigé, avec un test pour chacun : formulaire de flacon resté ouvert qui annulait un retrait ; ancienne erreur « pas confirmée » qui revenait et poussait à compter deux fois ; recette changée pendant l'envoi, sans annonce du résultat ; réponses arrivées dans le désordre ; « flacon fini » conservé après une annulation.
- Corrigé, accessibilité : le rachat est annoncé (testé) ; le focus n'est plus perdu si le flacon a disparu, et la zone d'annonce reste toujours en place (sans test).
- Non traité : aucun essai sur un vrai téléphone ni avec un lecteur d'écran. Pas de sauvegarde de la base, hors du périmètre.
- Limite connue : un rachat dont la réponse s'est perdue peut encore créer un doublon si on le refait.
