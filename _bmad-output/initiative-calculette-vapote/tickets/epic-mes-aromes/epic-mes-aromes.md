---
type: epic
title: "Mes arômes"
parent: initiative-calculette-vapote
covers: [CAP-3, CAP-4]
okrs: [OKR-2]
invariants: [INV-4, INV-5]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: []
after: []
refined: false
risk: low
---

# Mes arômes

## Description

E02 du PRD. Cet epic livre la liste des flacons avec leur dosage et leur reste, derrière une connexion.

## Outcome

un flacon ajouté sur le téléphone apparaît sur l'ordinateur, et son reste baisse après une bouteille confirmée.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Fonds vidés :** flacons entamés finis grâce à un mélange proposé | 0 | 1 | 2 | 1 par bouteille | Stock des flacons | E02, E03 |

## Invariants

- **INV-4 — Stock confirmé :** L'appli ne doit retirer une quantité du stock qu'après la confirmation de Tarek.
- **INV-5 — Historique conservé :** SI Tarek change d'appareil, ALORS l'appli doit lui rendre tout son historique.

## Done when

- un flacon ajouté sur le téléphone apparaît sur l'ordinateur, et son reste baisse après une bouteille confirmée.

## Boundaries

- Non-goal: ce que livrent les autres epics de l'initiative.

## References

- parent — _bmad-output/initiative-calculette-vapote/initiative-calculette-vapote.md, section Capabilities
- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md, section Epic map

## Notes

- Decision: 2026-12-23, demande de Tarek : « rajouter mes liquides et pouvoir les refill ou même commencer avec des bouteilles entamées »
- Decision: 2026-12-23, demande de Tarek : « il faudra mettre en place une auth »
