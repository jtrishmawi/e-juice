---
type: initiative
title: "Calculette vapote"
okrs: [OKR-1, OKR-2, OKR-3]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
risk: low
---

# Calculette vapote

## Description

La calculette part du booster et des flacons de Tarek pour préparer chaque bouteille, finir les fonds de flacons et retrouver les bons mélanges. Le PRD validé porte le détail.

## Outcome

Tarek se sert de l'appli pour chaque bouteille, et ses fonds de flacons servent à quelque chose.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Bouteilles sans tâtonner :** part des bouteilles préparées avec l'appli sans modifier le volume à la main | Aucune | Toutes sauf une sur trois mois | Toutes sur trois mois | Toutes sur un an | Tarek compte pour E01, puis l'historique | E01, E04 |
| OKR-2 | **Fonds vidés :** flacons entamés finis grâce à un mélange proposé | 0 | 1 | 2 | 1 par bouteille | Stock des flacons | E02, E03 |
| OKR-3 | **Mélanges gardés :** mélanges proposés que Tarek classe « aimé » | 0 | 1 | 2 | Plus d'un sur deux | Mélanges aimés et ratés | E03 |

## Capabilities

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | Calculer une recette depuis un booster | E01 | OKR-1 |
| CAP-2 | Montrer où s'arrêter en versant | E01, E04 | OKR-1 |
| CAP-3 | Suivre ses arômes et ce qu'il en reste | E02 | OKR-2 |
| CAP-4 | Retrouver ses données sur chaque appareil | E02 | OKR-2 |
| CAP-5 | Proposer des mélanges qui vont ensemble | E03 | OKR-2, OKR-3 |
| CAP-6 | Se souvenir des mélanges aimés et ratés | E03 | OKR-3 |

## Invariants

- **INV-1 — Nicotine plafonnée :** L'appli ne doit jamais proposer une recette dont le taux de nicotine dépasse le taux demandé.
- **INV-2 — Mélange faisable :** SI les flacons de Tarek ne suffisent pas pour un mélange, ALORS l'appli doit afficher ce qui manque.
- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.
- **INV-4 — Stock confirmé :** L'appli ne doit retirer une quantité du stock qu'après la confirmation de Tarek.
- **INV-5 — Historique conservé :** SI Tarek change d'appareil, ALORS l'appli doit lui rendre tout son historique.

## Done when

- Tarek a préparé toutes ses bouteilles sur trois mois sans modifier le volume à la main (OKR-1, Good).
- Au moins un flacon entamé a été fini grâce à un mélange proposé (OKR-2, Passable).
- Au moins un mélange proposé est classé « aimé » (OKR-3, Passable).
- La calculette calcule une recette quand le m5 est éteint (INV-3).

## Boundaries

- Non-goal: demander à Tarek d'étiqueter ses arômes à la main.
- Non-goal: tirer au hasard tous les arômes d'un mélange.
- Plus tard: arômes à découvrir, application mobile, ouverture au public.
- Touch point: API du m5 — accords proposés ; owner: epic-melanges-et-recettes

## References

- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md

## Notes

- Decision: 2026-12-23, ordre E01, E02, E03, et E04 à part, validé par Tarek dans le PRD.
- Decision: 2026-12-24, OQ-1 tranchée par un essai sur six arômes : le modèle seul ne les connaît pas, l'agent `research` de Keyof trouve leurs saveurs sur le web. Détail dans epic-melanges-et-recettes.
- Decision: 2026-12-23, OQ-2 tranchée par Tarek : un mot de passe unique pour le moment, une vraie authentification plus tard.
- Open question: OQ-3, ce que TypeGPU permet sur le téléphone de Tarek. Un prototype, avant E04.
- Parked: OQ-4, par quoi remplacer l'API du m5 si l'appli devient publique. Tarek, avant l'achat du domaine.
