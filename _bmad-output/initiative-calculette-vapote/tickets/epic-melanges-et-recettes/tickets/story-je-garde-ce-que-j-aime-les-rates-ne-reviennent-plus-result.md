---
title: "Je garde ce que j'aime, les ratés ne reviennent plus"
ticket: 2
status: built
interactive: true
review: "medium"
baseline_revision: "219eaf71b588d04d0459a4d0ba5dc5cb4d101ca8"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (240 tests) et `pnpm build` passent. Les cas « navigateur » ont été essayés sur le serveur de développement, avec une base temporaire et une fausse API Keyof, surtout avant les corrections de la relecture. Après elles, seuls le retrait d'un mélange gardé et le changement de nom d'un arôme ont été réessayés dans le navigateur.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E03-REQ-21 | `src/server/ratings.ts`, `src/components/rating-field.tsx` | `ratings.test.ts` « replaces a rating, for every session » ; navigateur | « Avis : raté, « trop sucré » » |
| E03-REQ-22 | `src/server/ratings.ts`, `rateFlavor` | « holds for all the vials of the flavor, even bought later » | Un seul avis pour trois flacons |
| E03-REQ-23 | `rateBottle`, `rateFlavor` | « takes a rating back », « replaces a rating… » | Avis remplacé, puis retiré |
| E03-REQ-24 | `rating-field.tsx` | « keeps what was typed when the server does not answer » ; navigateur, serveur arrêté | Erreur, commentaire toujours là |
| E03-REQ-25 | `src/components/bottle-history.tsx` | « shows only the bottles with the chosen rating » | Seule l'aimée s'affiche |
| E03-REQ-26 | `listBottleLines` (`Stock.ts`), `redo` (`calculator.tsx`) | « fills the recipe with a bottle to make again » ; navigateur | 6 % et 7 %, nicotine inchangée |
| E03-REQ-27 | `listFailures` (`Mix.ts`) | « never proposes the flavors of a failed bottle again », « recognizes a failed mix whose flavor was renamed » ; navigateur | A+B écarté, A+B+C proposé |
| E03-REQ-28 | `listFailures`, `src/server/mixes.ts` | « never proposes a failed flavor, even rated during the search » | Mélange écarté |
| E03-REQ-29 | `describeRatings` (`src/server/mixes.ts`) | « tells the AI what was liked and what was not » | Avis et commentaires dans la demande |
| E03-REQ-30 | `summarizeMixes` (`Mix.ts`) | `Mix.test.ts` et « sums up what the proposed mixes brought » | 1 aimé, 1 raté, 1 flacon fini |
| E03-REQ-31 | `src/server/kept-mixes.ts`, `mix-card.tsx` | « keeps each mix once, across a restart and sessions » ; navigateur | Trois mélanges, sans doublon |
| E03-REQ-32 | `kept-mix-card.tsx`, `doseMixes` | « follows the volume of the recipe and what is left », « says what to buy again… » | Volumes doublés, manque affiché |
| E03-REQ-33 | `calculator.tsx`, `pickMix` | « fills the recipe with a kept mix » | 6 % et 7 %, 3 mg/mL inchangés |
| E03-REQ-34 | `takeOffKeptMix`, `removeKeptMix` | « takes off the one that was made, and the one that is removed » ; navigateur | Les deux quittent la liste |
| INV-3 | `calculator.tsx` | Navigateur, serveur arrêté | 4,0 mL devient 3,0 mL à 50 mL |
| INV-5 | `src/server/database.ts`, 4e migration | « upgrades a database that already holds bottles » ; navigateur, redémarrage puis nouvelle connexion | Bouteilles, avis et mélanges présents |
| Verify | Site déployé, vraie IA | Tarek | NOT VERIFIED : après la fusion |

## Choix faits

- Ruling: annuler une bouteille remet son mélange dans « À essayer », sauf si une autre bouteille du même mélange existe. Sinon une confirmation par erreur ferait perdre le mélange.
- Ruling: une bouteille retire le mélange gardé dès qu'elle a les mêmes arômes, même si les dosages ont changé. Il a été essayé.
- Ruling: un mélange gardé puis noté raté par un de ses arômes reste dans « À essayer ». C'est la liste de Tarek, pas une proposition ; il le retire lui-même.
- Ruling: un mélange gardé dont un arôme est renommé ou supprimé reste affiché, sans quantités, avec le nom de l'arôme absent.
- Ruling: dans le bilan, un même mélange fait deux fois compte une fois.
- Ruling: l'historique garde les noms d'origine. Le nom actuel du flacon sert seulement à reconnaître un mélange raté et à refaire une bouteille. Un flacon réutilisé pour un autre arôme peut donc écarter un mélange de trop.
- Ruling: sans demande contraire, tous les avis partent à l'IA, sans limite de nombre.

## Review

Niveau `medium`, un relecteur indépendant, tout `src/` couvert. Deux défauts moyens et sept petits, tous confirmés et corrigés : mélange raté qui revenait après un changement de nom, mélange rendu à « À essayer » alors qu'une autre bouteille existait, explication absente pour un arôme disparu, limite de 30 avis, bouteille refaite qui n'était plus « proposée », « Annuler » pendant un enregistrement, messages contradictoires, annonces pour lecteurs d'écran, focus déplacé. Aucun constat rejeté. L'annonce réelle par un lecteur d'écran est NOT VERIFIED.
