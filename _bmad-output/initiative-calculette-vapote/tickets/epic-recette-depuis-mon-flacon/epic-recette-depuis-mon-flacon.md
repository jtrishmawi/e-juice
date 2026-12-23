---
type: epic
title: "Recette depuis mon flacon"
parent: initiative-calculette-vapote
covers: [CAP-1, CAP-2]
okrs: [OKR-1]
invariants: [INV-1, INV-3]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: []
after: []
refined: true
risk: low
---

# Recette depuis mon flacon

## Description

E01 du PRD. Cet epic livre le volume total calculé depuis le booster, et les repères dans l'ordre de versement.

## Outcome

Tarek prépare une bouteille sans modifier le volume à la main.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Bouteilles sans tâtonner :** part des bouteilles préparées avec l'appli sans modifier le volume à la main | Aucune | Toutes sauf une sur trois mois | Toutes sur trois mois | Toutes sur un an | Tarek compte pour E01, puis l'historique | E01, E04 |

## Invariants

- **INV-1 — Nicotine plafonnée :** L'appli ne doit jamais proposer une recette dont le taux de nicotine dépasse le taux demandé.
- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.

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
- **E01-REQ-12 (OKR-1) — Ordre de versement:** L'appli doit empiler les couches de la bouteille dans l'ordre arôme, booster, base, en partant du bas.
- **E01-REQ-13 — Graduations:** L'appli doit dessiner une graduation tous les 10 mL jusqu'à la taille de la bouteille choisie.
- **E01-REQ-14 — Repère proche:** QUAND le niveau atteint après un ingrédient est à 2 mL ou moins d'une graduation, l'appli doit situer ce niveau par rapport à cette graduation (« à 10 », « juste avant 10 » ou « juste après 10 »).
- **E01-REQ-15 — Repère éloigné:** QUAND le niveau atteint après un ingrédient est à plus de 2 mL de toute graduation, l'appli doit nommer les deux graduations qui l'encadrent (« entre 60 et 70 »).
- **E01-REQ-16 — Lisible au téléphone:** L'appli doit afficher la recette et la bouteille sans défilement horizontal sur un écran de 375 px de large.
- **E01-REQ-17 — Volume réduit:** QUAND Tarek modifie le volume total proposé, l'appli doit recalculer la quantité de chaque ingrédient pour ce volume, au taux de nicotine demandé.
- **E01-REQ-18 — Boosters insuffisants:** SI le volume saisi demande plus de booster que le nombre de boosters choisi, ALORS l'appli doit afficher une alerte avec la quantité de booster manquante en mL.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | La recette part du booster et de la bouteille, avec les poids | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-17, E01-REQ-18 | INV-1, INV-3 | OKR-1 |
| **S2** | La bouteille montre où s'arrêter | E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-16 | INV-3 | OKR-1 |

## Done when

- Tarek prépare une vraie bouteille sans modifier le volume à la main (OKR-1).
- La même recette se calcule réseau coupé, une fois la page ouverte (INV-3).

## Boundaries

- Non-goal: la liste d'arômes et leur stock ; owner: epic-mes-aromes.
- Non-goal: l'effet de liquide ; owner: epic-bouteille-vivante.
- Les réglages avancés (VG, concentration du booster) restent disponibles.

## References

- parent — _bmad-output/initiative-calculette-vapote/initiative-calculette-vapote.md, section Capabilities
- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md, section Epic map

## Notes

- Decision: 2026-12-23, Tarek part en général d'un seul booster de 10 mL pour 3 mg/mL.
- Decision: 2026-12-23, une recette sans nicotine contient seulement l'arôme et la base.
- Decision: 2026-12-23, Tarek a plusieurs bouteilles de tailles connues, dont 75 mL, graduées tous les 10 mL.
- Decision: 2026-12-23, Tarek demande les poids en grammes, car 9 mL sont difficiles à doser à l'œil.
- Decision: 2026-12-23, ordre de versement : arôme, nicotine, base.
- Decision: 2026-12-23, Tarek peut baisser le volume total proposé, car un booster entier est parfois trop. Le volume reste donc modifiable.
- Decision: 2026-12-23, baisser le volume pour faire moins de liquide ne compte pas contre OKR-1, qui vise les essais pour tomber sur 10 mL.
- Decision: 2026-12-23, sans nicotine, l'appli propose la taille de la bouteille choisie comme volume.
- Decision: 2026-12-23, le nombre de boosters reste modifiable.
- Decision: 2026-12-23, les poids s'affichent au dixième de gramme, avec le cumul pour verser sans remettre la balance à zéro.
