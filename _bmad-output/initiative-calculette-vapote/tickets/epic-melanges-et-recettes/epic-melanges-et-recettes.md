---
type: epic
title: "Mélanges et recettes"
parent: initiative-calculette-vapote
covers: [CAP-5, CAP-6]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-3]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: []
after: []
refined: false
risk: low
---

# Mélanges et recettes

## Description

E03 du PRD. Cet epic livre des mélanges proposés par l'IA, et le livre des mélanges aimés et ratés.

## Outcome

Tarek prépare un mélange proposé, et un mélange raté n'est plus proposé.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Fonds vidés :** flacons entamés finis grâce à un mélange proposé | 0 | 1 | 2 | 1 par bouteille | Stock des flacons | E02, E03 |
| OKR-3 | **Mélanges gardés :** mélanges proposés que Tarek classe « aimé » | 0 | 1 | 2 | Plus d'un sur deux | Mélanges aimés et ratés | E03 |

## Invariants

- **INV-1 — Nicotine plafonnée :** L'appli ne doit jamais proposer une recette dont le taux de nicotine dépasse le taux demandé.
- **INV-2 — Mélange faisable :** SI les flacons de Tarek ne suffisent pas pour un mélange, ALORS l'appli doit afficher ce qui manque.
- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.

## Done when

- Tarek prépare un mélange proposé, et un mélange raté n'est plus proposé.

## Boundaries

- Non-goal: ce que livrent les autres epics de l'initiative.

## References

- parent — _bmad-output/initiative-calculette-vapote/initiative-calculette-vapote.md, section Capabilities
- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md, section Epic map

## Notes

- Decision: 2026-12-23, demande de Tarek : « idéalement ça doit aller ensemble »
- Decision: 2026-12-23, demande de Tarek : « on pourrait laisser des feedbacks ou un moyen de garder des recettes »
- Decision: 2026-12-23, demande de Tarek : Roulette « seulement pour le 1er arôme, si le reste est au hasard ça va faire des mélanges pas bons »
- Decision: 2026-12-23, demande de Tarek : « je ne rajoute pas des mélanges que j'aime pas, je les jette ou les donne »
- Decision: 2026-12-23, demande de Tarek : « si un mélange est raté je devrais le noter quelque part et aussi ceux que j'aime bien je devrais les retrouver »
- Decision: 2026-12-23, demande de Tarek : « peut-être proposer des recettes à partir d'anciens arômes ou d'arômes à découvrir »
- Decision: 2026-12-23, demande de Tarek : Les accords viennent d'un modèle d'IA, par l'API du m5, « tant que le site m'est personnel »
- Decision: 2026-12-23, demande de Tarek : « une clé API pour le m5 »
