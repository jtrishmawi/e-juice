---
id: 2
type: story
title: "La bouteille montre où s'arrêter"
parent: epic-recette-depuis-mon-flacon
covers: [E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-16]
okrs: [OKR-1]
invariants: [INV-3]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-recette-depuis-mon-flacon/epic-recette-depuis-mon-flacon.md"]
after: [1]
refined: true
hitl: false
risk: low
---

# La bouteille montre où s'arrêter

## Description

Le dessin de la bouteille devient un guide pour verser.

- **L'ordre :** les couches partent du bas, dans l'ordre arôme, booster, base. Aujourd'hui, la base est dessinée en bas.
- **Les graduations :** une tous les 10 mL, comme sur les vraies bouteilles.
- **Les repères :** chaque couche dit où s'arrêter par rapport aux graduations.

## Requirements

- **E01-REQ-12 (OKR-1) — Ordre de versement:** L'appli doit empiler les couches de la bouteille dans l'ordre arôme, booster, base, en partant du bas.
- **E01-REQ-13 — Graduations:** L'appli doit dessiner une graduation tous les 10 mL jusqu'à la taille de la bouteille choisie.
- **E01-REQ-14 — Repère proche:** QUAND le niveau atteint après un ingrédient est à 2 mL ou moins d'une graduation, l'appli doit situer ce niveau par rapport à cette graduation (« à 10 », « juste avant 10 » ou « juste après 10 »).
- **E01-REQ-15 — Repère éloigné:** QUAND le niveau atteint après un ingrédient est à plus de 2 mL de toute graduation, l'appli doit nommer les deux graduations qui l'encadrent (« entre 60 et 70 »).
- **E01-REQ-16 — Lisible au téléphone:** L'appli doit afficher la recette et la bouteille sans défilement horizontal sur un écran de 375 px de large.

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome)
- Must not change: l'alerte quand la recette ne tient pas.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-12 | Recette par défaut | De bas en haut : arôme, booster, base | Test de l'écran |
| E01-REQ-13 | Bouteille de 75 mL | 7 graduations, de 10 à 70 | Test de l'écran |
| E01-REQ-14 | 3 mg/mL, arôme à 14 % | Arôme « juste avant 10 », booster « juste avant 20 » | Test de l'écran |
| E01-REQ-15 | Même recette | Base « entre 60 et 70 » | Test de l'écran |
| E01-REQ-16 | Écran de 375 px | Aucun défilement horizontal | Navigateur |

Verify: sur le téléphone, la recette à 3 mg/mL et 14 % affiche les trois repères, et les graduations correspondent à celles de la vraie bouteille.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-recette-depuis-mon-flacon/epic-recette-depuis-mon-flacon.md, section Requirements
