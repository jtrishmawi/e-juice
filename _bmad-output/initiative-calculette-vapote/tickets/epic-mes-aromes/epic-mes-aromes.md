---
type: epic
title: "Mes arômes"
parent: initiative-calculette-vapote
covers: [CAP-3, CAP-4]
okrs: [OKR-2]
invariants: [INV-3, INV-4, INV-5]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: []
after: []
refined: true
risk: medium
---

# Mes arômes

## Description

E02 du PRD. Cet epic livre la liste des flacons avec leur dosage et leur reste, derrière un mot de passe. La recette se sert dans cette liste, et le stock baisse quand Tarek confirme une bouteille.

## Outcome

Un flacon ajouté sur le téléphone apparaît sur l'ordinateur, et son reste baisse après une bouteille confirmée.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Fonds vidés :** flacons entamés finis grâce à un mélange proposé | 0 | 1 | 2 | 1 par bouteille | Stock des flacons | E02, E03 |

## Invariants

- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.
- **INV-4 — Stock confirmé :** L'appli ne doit retirer une quantité du stock qu'après la confirmation de Tarek.
- **INV-5 — Historique conservé :** SI Tarek change d'appareil, ALORS l'appli doit lui rendre tout son historique.

## Requirements

**Connexion**

- **E02-REQ-01 — Mot de passe:** SI une personne non connectée demande les flacons ou l'historique, ALORS l'appli doit demander le mot de passe à la place des données.
- **E02-REQ-02 — Mot de passe faux:** SI le mot de passe saisi est faux, ALORS l'appli doit refuser la connexion avec un message d'erreur.
- **E02-REQ-03 — Essais limités:** SI 5 mots de passe faux sont saisis en 15 minutes, ALORS l'appli doit refuser tout nouvel essai pendant 15 minutes.
- **E02-REQ-04 — Rester connecté:** QUAND Tarek se connecte sur un appareil, l'appli doit y garder la connexion pendant 90 jours.
- **E02-REQ-05 — Se déconnecter:** QUAND Tarek se déconnecte, l'appli doit redemander le mot de passe sur cet appareil.
- **E02-REQ-06 — Calculette ouverte:** TANT QUE personne n'est connecté, l'appli doit calculer une recette avec un arôme saisi à la main.

**Flacons**

- **E02-REQ-07 — Ajouter un flacon:** QUAND Tarek ajoute un flacon, l'appli doit enregistrer son nom, sa marque, sa taille en mL, son dosage en % et son reste en mL.
- **E02-REQ-08 — Plein par défaut:** QUAND Tarek ajoute un flacon sans saisir de reste, l'appli doit enregistrer un reste égal à la taille.
- **E02-REQ-09 — Reste impossible:** SI le reste saisi est négatif ou dépasse la taille du flacon, ALORS l'appli doit refuser l'enregistrement avec un message d'erreur.
- **E02-REQ-10 — Liste:** L'appli doit afficher le nom, la marque, le dosage, le reste et la taille de chaque flacon qui n'est pas vide.
- **E02-REQ-11 — Chaque appareil:** QUAND Tarek ouvre la liste sur un autre appareil connecté, l'appli doit afficher les mêmes flacons.
- **E02-REQ-12 — Corriger:** QUAND Tarek modifie un flacon, l'appli doit enregistrer les nouvelles valeurs.
- **E02-REQ-13 — Racheter:** QUAND Tarek rachète un arôme, l'appli doit créer un nouveau flacon plein, séparé des autres, avec le même nom, la même marque, la même taille et le même dosage.
- **E02-REQ-14 — Anciens arômes:** QUAND le dernier flacon non vide d'un arôme tombe à 0 mL, l'appli doit afficher cet arôme dans les anciens arômes.
- **E02-REQ-15 — Supprimer:** QUAND Tarek confirme la suppression d'un flacon, l'appli doit retirer ce flacon de la liste.
- **E02-REQ-16 — Enregistrement raté:** SI le serveur ne répond pas pendant un enregistrement, ALORS l'appli doit afficher une erreur en gardant la saisie à l'écran.
- **E02-REQ-17 — Données gardées:** QUAND une nouvelle version de l'appli est déployée, l'appli doit garder tous les flacons et tout l'historique.

**Bouteilles**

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

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Mes flacons me suivent sur chaque appareil, derrière un mot de passe | E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17 | INV-3, INV-5 | — |
| **S2** | Ma bouteille se sert dans mes flacons, et le stock baisse | E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-28, E02-REQ-29, E02-REQ-30, E02-REQ-31, E02-REQ-32 | INV-3, INV-4, INV-5 | OKR-2 |

## Done when

- Un flacon ajouté sur le téléphone apparaît sur l'ordinateur.
- Le reste d'un flacon baisse après une vraie bouteille confirmée, et revient si Tarek l'annule.
- Les flacons et l'historique sont toujours là après un nouveau déploiement (INV-5).
- La calculette calcule une recette sans connexion et réseau coupé, une fois la page ouverte (INV-3).
- L'historique dit quelle bouteille a fini un flacon (OKR-2).

## Boundaries

- Non-goal: proposer des mélanges, et classer une bouteille « aimé » ou « raté » ; owner: epic-melanges-et-recettes.
- Non-goal: l'API du m5 et sa clé ; owner: epic-melanges-et-recettes.
- Non-goal: plusieurs comptes ou une authentification complète, que Tarek remet à plus tard.
- Non-goal: le stock de boosters et de base.
- Non-goal: les tailles de bouteille, qui restent dans chaque navigateur (E01-REQ-06).

## References

- parent — _bmad-output/initiative-calculette-vapote/initiative-calculette-vapote.md, section Capabilities
- prd — _bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md, section Epic map

## Notes

- Decision: 2026-12-23, demande de Tarek : « rajouter mes liquides et pouvoir les refill ou même commencer avec des bouteilles entamées »
- Decision: 2026-12-23, demande de Tarek : « il faudra mettre en place une auth »
- Decision: 2026-12-23, Tarek estime le reste d'un flacon à l'œil.
- Decision: 2026-12-23, un arôme racheté donne un nouveau flacon, pour rester cohérent avec la réalité.
- Decision: 2026-12-23, un arôme fini passe dans les anciens arômes.
- Decision: 2026-12-23, quand il manque de l'arôme, l'appli prévient et propose un volume plus petit, un rachat ou une recette alternative.
- Decision: 2026-12-23, Tarek peut annuler une bouteille confirmée, pour les erreurs.
- Decision: 2026-12-23, un mot de passe unique pour le moment, une vraie authentification plus tard.
- Decision: 2026-12-23, pas de PRD ni d'architecture propres à cet epic : projet personnel, et Tarek a tranché les points ouverts.
- Decision: 2026-12-23, validé par Tarek : la recette alternative est ici un autre arôme de la liste qui suffit. Les mélanges proposés par l'IA viennent avec epic-melanges-et-recettes.
- Decision: 2026-12-23, validé par Tarek : le reste estimé à l'œil se saisit en mL.
- Decision: 2026-12-23, validé par Tarek : un arôme est reconnu à son nom et à sa marque. Tarek choisit un arôme, et l'appli vide d'abord son flacon le plus entamé.
- Decision: 2026-12-23, validé par Tarek : la connexion dure 90 jours, car Tarek prépare une bouteille toutes les trois à quatre semaines.
- Decision: 2026-12-23, validé par Tarek : 5 essais ratés bloquent la connexion pendant 15 minutes, car le site est ouvert sur Internet.
- Decision: 2026-12-23, validé par Tarek : Tarek peut annuler n'importe quelle bouteille de l'historique, sans limite de temps.
- Parked: la sauvegarde des données en cas de panne du serveur.
