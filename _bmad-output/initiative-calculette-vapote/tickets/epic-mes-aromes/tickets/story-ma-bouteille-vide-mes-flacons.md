---
id: 2
type: story
title: "Ma bouteille vide mes flacons"
parent: epic-mes-aromes
covers: [E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-28, E02-REQ-29, E02-REQ-30, E02-REQ-31, E02-REQ-32]
okrs: [OKR-2]
invariants: [INV-3, INV-4, INV-5]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-mes-aromes/epic-mes-aromes.md"]
after: [1]
refined: true
hitl: false
risk: medium
---

# Ma bouteille vide mes flacons

## Description

La recette se sert dans la liste de flacons, et le stock suit les bouteilles préparées.

- **Choisir :** Tarek prend un arôme de sa liste, et son dosage se remplit.
- **S'il en manque :** l'appli dit combien, et propose un volume plus petit, un rachat ou un autre arôme.
- **Confirmer :** une fois la bouteille préparée, Tarek confirme et le stock baisse. Le flacon le plus entamé se vide en premier.
- **Revoir :** chaque bouteille confirmée reste dans l'historique. En cas d'erreur, Tarek l'annule et récupère son stock.

## Requirements

- **E02-REQ-18 — Choisir un arôme:** QUAND Tarek choisit un arôme de sa liste, l'appli doit remplir le nom et le dosage dans la recette.
- **E02-REQ-19 — Pas assez d'arôme:** SI les flacons d'un arôme contiennent moins que la recette, ALORS l'appli doit afficher la quantité manquante en mL.
- **E02-REQ-20 — Volume plus petit:** SI les flacons d'un arôme contiennent moins que la recette, ALORS l'appli doit proposer le plus grand volume faisable avec le reste, arrondi au dixième de mL inférieur.
- **E02-REQ-21 — Rachat proposé:** SI les flacons d'un arôme contiennent moins que la recette, ALORS l'appli doit proposer de racheter cet arôme.
- **E02-REQ-22 — Autre arôme:** SI les flacons d'un arôme contiennent moins que la recette, ALORS l'appli doit proposer les autres arômes de la liste qui suffisent, à leur propre dosage, pour le même volume.
- **E02-REQ-23 — Confirmer:** QUAND Tarek confirme une bouteille, l'appli doit retirer du stock le volume de chaque arôme choisi dans la liste.
- **E02-REQ-24 — Flacon entamé d'abord:** QUAND un arôme a plusieurs flacons, l'appli doit retirer le volume du flacon qui a le plus petit reste, puis des suivants.
- **E02-REQ-25 — Jamais sous zéro:** SI une bouteille confirmée demande plus que le stock, ALORS l'appli doit mettre à 0 mL le reste des flacons de cet arôme.
- **E02-REQ-26 — Une seule fois:** SI la même confirmation arrive deux fois, ALORS l'appli doit retirer le volume une seule fois.
- **E02-REQ-27 — Confirmation ratée:** SI le serveur ne répond pas à une confirmation, ALORS l'appli doit afficher une erreur sans annoncer la bouteille comme préparée.
- **E02-REQ-28 — Historique:** QUAND Tarek confirme une bouteille, l'appli doit enregistrer sa date, son volume proposé, son volume final, son taux de nicotine et le volume de chaque ingrédient.
- **E02-REQ-29 — Revoir ses bouteilles:** L'appli doit afficher les bouteilles confirmées, de la plus récente à la plus ancienne.
- **E02-REQ-30 — Annuler:** QUAND Tarek annule une bouteille confirmée, l'appli doit rendre à chaque flacon la quantité que cette bouteille avait retirée.
- **E02-REQ-31 — Bouteille annulée:** QUAND Tarek annule une bouteille confirmée, l'appli doit la retirer de l'historique.
- **E02-REQ-32 (OKR-2) — Flacon fini:** QUAND une bouteille confirmée vide un flacon, l'appli doit enregistrer quelle bouteille l'a fini.

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome), `INV-4` (stock confirmé), `INV-5` (historique conservé)
- Must not change: un arôme saisi à la main reste possible, et ne touche pas au stock.

## Verification

Recette de départ : 1 booster à 20 mg/mL, 3 mg/mL, arôme à 14 %, soit 66,7 mL dont 9,3 mL d'arôme.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-18 | Choix d'un arôme dosé à 14 % | Nom et 14 % remplis, 9,3 mL d'arôme | Test de l'écran |
| E02-REQ-19, 20 | Reste de 6 mL | Il manque 3,3 mL ; volume proposé 42,8 mL | Test des modèles et de l'écran |
| E02-REQ-21 | Même cas, rachat accepté | Un flacon plein s'ajoute, l'alerte disparaît | Test de l'écran |
| E02-REQ-22 | Même cas, avec un arôme à 10 % qui a 7 mL et un autre à 10 % qui a 5 mL | Seul l'arôme à 7 mL est proposé, car il en faut 6,7 | Test des modèles |
| E02-REQ-23, INV-4 | Flacon de 30 mL : recette calculée, puis confirmée | Reste 30 mL, puis 20,7 mL | Test du serveur |
| E02-REQ-24, 32 | Deux flacons du même arôme, 6 et 30 mL, bouteille confirmée | Restes 0 et 26,7 mL ; la bouteille est notée sur le premier flacon | Test du serveur |
| E02-REQ-25 | Reste de 6 mL, bouteille confirmée malgré l'alerte | Reste 0 mL | Test négatif |
| E02-REQ-26 | Même confirmation envoyée deux fois | Une bouteille, 9,3 mL retirés une fois | Test du serveur |
| E02-REQ-27 | Serveur coupé pendant la confirmation | Erreur ; stock et historique inchangés | Test négatif |
| E02-REQ-28, 29, INV-5 | Deux bouteilles confirmées, l'historique ouvert dans un autre navigateur | Les deux, la plus récente en haut, avec volumes et taux | Navigateur, deux sessions |
| E02-REQ-30, 31 | Annulation de la bouteille d'E02-REQ-25 | Reste 6 mL, et la bouteille n'est plus dans l'historique | Test du serveur |
| INV-3 | Réseau coupé une fois la page ouverte | La recette se calcule toujours | Navigateur |

Verify: préparer une vraie bouteille avec un arôme de la liste, la confirmer, voir le reste baisser sur l'autre appareil, puis l'annuler et le voir remonter.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-mes-aromes/epic-mes-aromes.md, section Requirements

## Notes

- Decision: 2026-12-23, validé par Tarek : une annulation ne remplit jamais un flacon au-delà de sa taille, et ignore un flacon supprimé entre-temps.
