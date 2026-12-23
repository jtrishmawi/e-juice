---
id: 1
type: story
title: "Le volume part de mon booster"
parent: epic-recette-depuis-mon-flacon
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-17, E01-REQ-18]
okrs: [OKR-1]
invariants: [INV-1, INV-3]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-recette-depuis-mon-flacon/epic-recette-depuis-mon-flacon.md"]
after: []
refined: true
hitl: false
risk: medium
---

# Le volume part de mon booster

## Description

La calculette propose le volume total, et Tarek peut le changer.

- **Avec nicotine :** le booster de 10 mL et le taux voulu donnent le volume.
- **Pour en faire moins :** Tarek baisse le volume, et la dose de booster baisse avec lui. Le taux ne change pas.
- **Sans nicotine :** la bouteille choisie donne le volume, et la recette contient seulement l'arôme et la base.
- **Pour doser :** chaque ingrédient a son volume, son poids en grammes et le poids cumulé.
- **Les bouteilles :** Tarek enregistre ses tailles une fois, dans le navigateur.

## Requirements

- **E01-REQ-01 (OKR-1) — Volume depuis le booster:** QUAND Tarek saisit un taux de nicotine supérieur à 0, l'appli doit calculer le volume total avec la formule : nombre de boosters × 10 mL × concentration du booster ÷ taux.
- **E01-REQ-02 — Un booster par défaut:** L'appli doit proposer 1 booster par défaut.
- **E01-REQ-03 — Sans nicotine:** QUAND Tarek saisit un taux de nicotine de 0, l'appli doit prendre la taille de la bouteille choisie comme volume total.
- **E01-REQ-04 — Recette sans booster:** TANT QUE le taux de nicotine est de 0, l'appli doit afficher une recette sans booster.
- **E01-REQ-05 — Choix de la bouteille:** QUAND Tarek choisit une taille de bouteille enregistrée, l'appli doit utiliser cette taille pour la recette.
- **E01-REQ-06 — Tailles gardées:** QUAND Tarek ajoute une taille de bouteille, l'appli doit garder cette taille dans le navigateur.
- **E01-REQ-07 — Bouteille trop petite:** SI le volume total dépasse la taille de la bouteille choisie, ALORS l'appli doit afficher une alerte avec les deux volumes.
- **E01-REQ-08 — Recette impossible:** SI le volume des arômes et du booster dépasse le volume total, ALORS l'appli doit afficher une alerte à la place de la recette.
- **E01-REQ-09 — Taux impossible:** SI le taux demandé dépasse la concentration du booster, ALORS l'appli doit afficher une erreur à la place de la recette.
- **E01-REQ-10 — Poids par ingrédient:** L'appli doit afficher le volume en mL et le poids en grammes de chaque ingrédient, au dixième.
- **E01-REQ-11 — Poids cumulé:** L'appli doit afficher le poids total versé après chaque ingrédient, au dixième de gramme.
- **E01-REQ-17 — Volume réduit:** QUAND Tarek modifie le volume total proposé, l'appli doit recalculer la quantité de chaque ingrédient pour ce volume, au taux de nicotine demandé.
- **E01-REQ-18 — Boosters insuffisants:** SI le volume saisi demande plus de booster que le nombre de boosters choisi, ALORS l'appli doit afficher une alerte avec la quantité de booster manquante en mL.

## Invariants & Boundaries

- Binding invariants: `INV-1` (nicotine plafonnée), `INV-3` (calculette autonome)
- Must not change: les réglages avancés, et plusieurs arômes dans une même recette.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, 02 | Ouverture, 3 mg/mL, booster à 20 mg/mL | Volume total 66,7 mL, 1 booster | Test des modèles et de l'écran |
| E01-REQ-03, 04 | 0 mg/mL, bouteille de 75 mL | Volume total 75 mL, aucune ligne booster | Test de l'écran |
| E01-REQ-05, 06 | Ajout d'une bouteille de 100 mL, puis rechargement de la page | La taille 100 mL est toujours proposée | Test de l'écran |
| E01-REQ-07 | 2 boosters, 3 mg/mL, bouteille de 75 mL | Alerte : 133,3 mL pour une bouteille de 75 mL | Test négatif |
| E01-REQ-08 | 3 mg/mL, arôme à 90 % | Alerte, aucune recette | Test négatif |
| E01-REQ-09 | 25 mg/mL, booster à 20 mg/mL | Erreur, aucune recette | Test négatif |
| E01-REQ-10 | 3 mg/mL, arôme à 14 %, tout à 50 % de VG | Arôme 9,3 mL et 10,7 g ; booster 10,0 mL et 11,4 g ; base 47,3 mL et 54,1 g | Test des modèles |
| E01-REQ-11 | Même recette | Cumul 10,7 g, 22,1 g, 76,2 g | Test des modèles |
| E01-REQ-17 | Même recette, volume baissé à 50 mL | Arôme 7,0 mL et 8,0 g ; booster 7,5 mL et 8,6 g ; base 35,5 mL et 40,6 g | Test des modèles et de l'écran |
| E01-REQ-18 | 1 booster, 3 mg/mL, volume monté à 75 mL | Alerte : il manque 1,3 mL de booster | Test négatif |
| INV-1 | Taux de 1 à 20 mg/mL | Le taux de la recette ne dépasse jamais le taux demandé | Test des modèles |

Verify: sur le téléphone, saisir 3 mg/mL et un arôme à 14 %. L'appli affiche 66,7 mL sans que le volume ait été saisi.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-recette-depuis-mon-flacon/epic-recette-depuis-mon-flacon.md, section Requirements
