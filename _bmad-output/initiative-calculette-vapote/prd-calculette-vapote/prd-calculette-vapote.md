---
title: "Calculette vapote"
template: prd
label: "Initiative PRD"
version: 1.5.0
status: final
created: "2026-12-23"
updated: "2026-12-23"
sources:
  - CLAUDE.md
  - src/models/Batch.ts
  - src/models/Liquid.ts
  - src/components/calculator.tsx
  - src/components/bottle.tsx
---

# Calculette vapote

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users

Ce document s'adresse à Tarek et aux agents qui construiront chaque epic. Il part du code actuel de la calculette et des réponses de Tarek.

Une seule personne utilise l'appli aujourd'hui : Tarek, surtout sur téléphone, parfois sur ordinateur. Tarek prépare une bouteille d'environ 75 mL toutes les trois à quatre semaines. Un nom de domaine viendra si l'appli en vaut la peine.

- **Le calcul est pris à l'envers.** Les flacons de nicotine font 10 mL. Tarek modifie le volume total à la main jusqu'à ce que la nicotine tombe sur 10 mL.
- **Le dosage se fait à l'œil.** La bouteille est graduée tous les 10 mL. Tarek verse l'arôme, puis la nicotine, et complète avec la base. Doser 9 mL à l'œil est difficile, d'où le besoin des poids en grammes.
- **Des fonds d'arômes s'accumulent.** Certains flacons n'ont plus assez d'arôme pour une bouteille entière. Tarek aimerait les mélanger entre eux.
- **Le choix se fait au hasard.** Tarek prend le premier arôme qui lui tombe sous la main et vérifie son dosage. La marque la plus consommée est Kung Fruits.

**Ce qui existe déjà** (recherche rapide du 2026-12-23, non exhaustive) :

| Outil | Ce qu'il couvre | Limite pour ce besoin |
|---|---|---|
| [E-Liquid-Recipes](https://e-liquid-recipes.com/) | Liste de ses arômes et recettes faisables avec eux (« What can I make? »), d'après des résultats de recherche ; le site a refusé la lecture directe | Quantité restante par flacon non confirmée |
| [Vape Mixer](https://apps.apple.com/us/app/id6759222982) (iOS, en français) | Dosage du booster, bibliothèque d'arômes et de boosters | Sa fiche ne mentionne ni quantité restante, ni recettes faisables, ni flacon de 10 mL entier |
| [Liquid Database](https://github.com/Schneppi/Liquid-Database) (ordinateur) | Recettes, stock de concentrés | Testé sur macOS seulement, pas sur téléphone |

## OKRs

**Objectif : Tarek se sert de l'appli pour chaque bouteille, et ses fonds de flacons servent à quelque chose.** Tarek juge le résultat trois mois après la mise en ligne de chaque epic, soit trois ou quatre bouteilles.

| ID | Mesure | Aujourd'hui | Passable | Good | Excellent | Comment on le lit | Epics |
|---|---|---|---|---|---|---|---|
| OKR-1 | **Bouteilles sans tâtonner :** part des bouteilles préparées avec l'appli sans modifier le volume à la main | Aucune | Toutes sauf une sur trois mois | Toutes sur trois mois | Toutes sur un an | Tarek compte pour E01, puis l'historique | E01, E04 |
| OKR-2 | **Fonds vidés :** flacons entamés finis grâce à un mélange proposé | 0 | 1 | 2 | 1 par bouteille | Stock des flacons | E02, E03 |
| OKR-3 | **Mélanges gardés :** mélanges proposés que Tarek classe « aimé » | 0 | 1 | 2 | Plus d'un sur deux | Mélanges aimés et ratés | E03 |

**Garde-fou d'OKR-2 :** le nombre de mélanges ratés. Vider un flacon dans une bouteille que Tarek jette ne compte pas.

## Scope and non-goals

**Maintenant**
- Calculer une recette depuis un booster de 10 mL, avec les poids et les repères de versement.
- Tenir la liste de ses flacons, même entamés, et les recharger.
- Retrouver ses données sur le téléphone et l'ordinateur.
- Proposer des mélanges qui vont ensemble, y compris avec d'anciens arômes à racheter.
- Garder les mélanges aimés, et noter les ratés.
- Animer la bouteille avec un effet de liquide.

**Plus tard**
- Proposer des arômes à découvrir, quand les mélanges marchent bien.
- Une application mobile, si le site installé sur l'écran d'accueil ne suffit pas.
- L'ouverture au public et le nom de domaine, si Tarek juge que l'appli en vaut la peine.

**Jamais**
- Demander à Tarek d'étiqueter ses arômes à la main.
- Tirer au hasard tous les arômes d'un mélange : seul le premier peut l'être.

| Dans l'appli actuelle | Ce qui se passe |
|---|---|
| Interface en français, réglages avancés (VG, booster) | Reste |
| Saisie du volume total, base dessinée en bas de la bouteille | Change |
| Liste de flacons, mélanges, historique | S'ajoute |
| Alerte quand la bouteille est trop petite | Ne doit pas disparaître |

## Invariants

- **INV-1 — Nicotine plafonnée :** L'appli ne doit jamais proposer une recette dont le taux de nicotine dépasse le taux demandé.
- **INV-2 — Mélange faisable :** SI les flacons de Tarek ne suffisent pas pour un mélange, ALORS l'appli doit afficher ce qui manque.
- **INV-3 — Calculette autonome :** SI le m5 ou le réseau est indisponible, ALORS la calculette doit continuer à calculer une recette.
- **INV-4 — Stock confirmé :** L'appli ne doit retirer une quantité du stock qu'après la confirmation de Tarek.
- **INV-5 — Historique conservé :** SI Tarek change d'appareil, ALORS l'appli doit lui rendre tout son historique.

## Shared nouns and seams

| Nom | Ce que c'est | États | Où il est conservé |
|---|---|---|---|
| Arôme | Un goût d'une marque, avec son dosage conseillé | Possédé, ancien | Serveur |
| Flacon | Un contenant d'arôme que Tarek possède, avec sa quantité restante | Plein, entamé, vide | Serveur |
| Booster | Un flacon de nicotine de 10 mL | Aucun | Réglage de la recette |
| Recette | Les ingrédients, leurs volumes et les repères de versement | Proposée, préparée | Serveur, une fois préparée |
| Mélange | Une recette avec plusieurs arômes | Proposé, aimé, raté | Serveur |

```mermaid
flowchart LR
  T[Téléphone ou ordinateur] -->|flacons, recettes, avis| S[Serveur de l'appli]
  S -->|arômes disponibles, goûts| M[API du m5]
  M -->|accords proposés| S
```

L'API du m5 tourne sur la machine de Tarek, qui gère les deux côtés.

**Protection décidée par Tarek :** une connexion protège les données, et une clé API protège le m5. La clé reste sur le serveur et n'arrive jamais dans le navigateur.

## Journeys

**UJ-1 — Préparer une bouteille.** Tarek n'a plus rien à vaper, prend son téléphone et repart avec une bouteille prête.

1. Tarek choisit un arôme et voit son dosage (E02, saisi à la main avant).
2. Tarek part de son booster de 10 mL, et l'appli donne le volume total (E01).
3. Tarek verse l'arôme, la nicotine, puis la base, en suivant les repères (E01, E04).
4. Tarek confirme la préparation, et le stock baisse (E02).

**UJ-2 — Finir ses fonds de flacons.** Tarek a plusieurs flacons presque vides et repart avec un mélange qui va ensemble.

1. Tarek choisit le premier arôme, ou le tire au sort (E03).
2. L'appli propose des arômes qui vont avec, selon ce qu'il reste (E03).
3. Tarek prépare la bouteille comme dans UJ-1 (E01).
4. Après l'avoir goûtée, Tarek classe le mélange « aimé » ou « raté », avec une note (E03).

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | Calculer une recette depuis un booster | E01 | OKR-1 |
| CAP-2 | Montrer où s'arrêter en versant | E01, E04 | OKR-1 |
| CAP-3 | Suivre ses arômes et ce qu'il en reste | E02 | OKR-2 |
| CAP-4 | Retrouver ses données sur chaque appareil | E02 | OKR-2 |
| CAP-5 | Proposer des mélanges qui vont ensemble | E03 | OKR-2, OKR-3 |
| CAP-6 | Se souvenir des mélanges aimés et ratés | E03 | OKR-3 |

## Epic map

Ordre confirmé par Tarek : E01, puis E02, puis E03. E04 avance à part. **E01 passe en premier** : il ne demande ni compte ni base de données, et sert dès la prochaine bouteille.

### E01: Recette depuis mon flacon

- **Porte :** CAP-1, CAP-2, OKR-1.
- **Livre :** le volume total calculé depuis le booster, et les repères dans l'ordre de versement.
- **Fini quand :** Tarek prépare une bouteille sans modifier le volume à la main.
- **Dépend de :** rien.

Saved for this epic:
- « je modifie le volume total pour tomber sur 10ml de nicotine parce que mes bouteilles font 10ml »
- Graduations tous les 10 mL, et poids en grammes pour chaque ingrédient.
- Ordre de versement : arôme, nicotine, base.
- Les bouteilles ont plusieurs tailles connues à l'avance, dont 75 mL. Un booster de 10 mL à 20 mg/mL pour 3 mg/mL donne 67 mL.
- Quand le volume calculé dépasse la bouteille, l'alerte « trop petite » s'affiche.

### E02: Mes arômes

- **Porte :** CAP-3, CAP-4, OKR-2.
- **Livre :** la liste des flacons avec leur dosage et leur reste, derrière une connexion.
- **Fini quand :** un flacon ajouté sur le téléphone apparaît sur l'ordinateur, et son reste baisse après une bouteille confirmée.
- **Dépend de :** E01 pour les quantités de la recette.

Saved for this epic:
- « rajouter mes liquides et pouvoir les refill ou même commencer avec des bouteilles entamées »
- « il faudra mettre en place une auth »

### E03: Mélanges et recettes

- **Porte :** CAP-5, CAP-6, OKR-2, OKR-3.
- **Livre :** des mélanges proposés par l'IA, et le livre des mélanges aimés et ratés.
- **Fini quand :** Tarek prépare un mélange proposé, et un mélange raté n'est plus proposé.
- **Dépend de :** E02 pour les flacons, et de l'essai OQ-1.

Saved for this epic:
- « idéalement ça doit aller ensemble »
- « on pourrait laisser des feedbacks ou un moyen de garder des recettes »
- Roulette « seulement pour le 1er arôme, si le reste est au hasard ça va faire des mélanges pas bons »
- « je ne rajoute pas des mélanges que j'aime pas, je les jette ou les donne »
- « si un mélange est raté je devrais le noter quelque part et aussi ceux que j'aime bien je devrais les retrouver »
- « peut-être proposer des recettes à partir d'anciens arômes ou d'arômes à découvrir »
- Les accords viennent d'un modèle d'IA, par l'API du m5, « tant que le site m'est personnel »
- « une clé API pour le m5 »

### E04: Bouteille vivante

- **Porte :** CAP-2, OKR-1.
- **Livre :** un effet de liquide animé, posé sur les repères de versement.
- **Fini quand :** la bouteille animée tourne sur le téléphone de Tarek, et les repères restent lisibles.
- **Dépend de :** E01 pour les repères, et du prototype OQ-3.

## Deferred decisions and risks

| ID | À décider | Qui tranche | Quand |
|---|---|---|---|
| OQ-1 | **Accords par IA :** le modèle du m5 connaît-il assez les arômes de Tarek | Un essai avec 5 ou 6 flacons | Avant E03 |
| OQ-2 | **Connexion :** quel système d'authentification utiliser | L'architecture | Avant E02 |
| OQ-3 | **Effet de liquide :** ce que TypeGPU permet sur le téléphone de Tarek, et avec son mode de secours WebGL 2 | Un prototype | Avant E04 |
| OQ-4 | **Ouverture au public :** par quoi remplacer l'API du m5, réservée à l'usage personnel | Tarek | Avant l'achat du domaine |

| Risque | Ce qu'on fait |
|---|---|
| L'IA propose des mélanges mauvais, et Tarek jette la bouteille | Essai avant E03, et mémoire des ratés |
| L'appli sert une fois par mois, et le stock n'est pas tenu à jour | Le stock baisse sur une simple confirmation |
| La bouteille animée prend le temps des autres blocs | E04 avance à part et ne bloque rien |
