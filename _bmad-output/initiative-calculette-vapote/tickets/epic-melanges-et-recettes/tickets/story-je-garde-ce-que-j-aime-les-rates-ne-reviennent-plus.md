---
id: 2
type: story
title: "Je garde ce que j'aime, les ratés ne reviennent plus"
parent: epic-melanges-et-recettes
covers: [E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25, E03-REQ-26, E03-REQ-27, E03-REQ-28, E03-REQ-29, E03-REQ-30, E03-REQ-31, E03-REQ-32, E03-REQ-33, E03-REQ-34]
okrs: [OKR-2, OKR-3]
invariants: [INV-3, INV-5]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-melanges-et-recettes/epic-melanges-et-recettes.md"]
after: [1]
refined: true
hitl: false
risk: low
---

# Je garde ce que j'aime, les ratés ne reviennent plus

## Description

Tarek garde les mélanges qui lui plaisent pour plus tard, donne son avis après avoir goûté, et l'appli s'en souvient.

- **Garder :** un mélange proposé, ou tous d'un coup, va dans une liste « À essayer ». Il en sort quand la bouteille est préparée ou quand Tarek le retire. À construire en premier.
- **Noter :** « aimé » ou « raté », avec un commentaire si besoin. Cela vaut pour une bouteille de l'historique comme pour un arôme.
- **Retrouver :** Tarek filtre ses bouteilles aimées ou ratées, et refait une bouteille en un geste.
- **Apprendre :** un mélange raté ou un arôme raté n'est plus proposé. L'IA lit aussi les commentaires, comme « trop sucré ».
- **Mesurer :** un petit bilan compte les mélanges aimés, les ratés et les flacons finis.

## Requirements

- **E03-REQ-21 — Noter une bouteille:** QUAND Tarek note une bouteille de l'historique, l'appli doit enregistrer « aimé » ou « raté », avec un commentaire facultatif.
- **E03-REQ-22 — Noter un arôme:** QUAND Tarek note un arôme, l'appli doit enregistrer « aimé » ou « raté », avec un commentaire facultatif, pour tous les flacons de cet arôme.
- **E03-REQ-23 — Changer d'avis:** QUAND Tarek change ou retire un avis, l'appli doit remplacer l'ancien.
- **E03-REQ-24 — Avis non enregistré:** SI le serveur ne répond pas pendant l'enregistrement d'un avis, ALORS l'appli doit afficher une erreur en gardant la saisie à l'écran.
- **E03-REQ-25 — Retrouver:** QUAND Tarek filtre ses bouteilles sur « aimé » ou « raté », l'appli doit afficher seulement les bouteilles qui ont cet avis.
- **E03-REQ-26 — Refaire:** QUAND Tarek refait une bouteille de l'historique, l'appli doit remplir la recette avec ses arômes et leurs dosages.
- **E03-REQ-27 — Mélange raté:** L'appli ne doit jamais proposer un mélange qui réunit exactement les arômes d'une bouteille ratée, quels que soient les dosages.
- **E03-REQ-28 — Arôme raté:** L'appli ne doit jamais proposer un mélange qui contient un arôme raté.
- **E03-REQ-29 — Goûts:** QUAND Tarek demande des mélanges, l'appli doit transmettre à l'IA ses avis et ses commentaires.
- **E03-REQ-30 (OKR-2, OKR-3) — Bilan:** L'appli doit afficher le nombre de mélanges proposés aimés, le nombre de mélanges proposés ratés, et le nombre de flacons finis par des mélanges proposés qui ne sont pas ratés.
- **E03-REQ-31 — Garder un mélange:** QUAND Tarek garde un mélange proposé, ou tous les mélanges affichés d'un coup, l'appli doit les enregistrer sur le serveur dans sa liste « À essayer », une seule fois chacun.
- **E03-REQ-32 — Liste à essayer:** L'appli doit afficher pour chaque mélange gardé ses arômes, leur dosage en %, leur volume en mL, la phrase qui explique l'accord, ce qui manque en mL et les arômes à racheter, recalculés avec le volume de la recette et les flacons du moment.
- **E03-REQ-33 — Choisir un mélange gardé:** QUAND Tarek choisit un mélange gardé, l'appli doit remplir la recette avec ses arômes et leurs dosages, sans changer la nicotine demandée.
- **E03-REQ-34 — Ranger:** QUAND Tarek confirme une bouteille faite d'un mélange gardé, ou retire ce mélange, l'appli doit l'enlever de la liste « À essayer ».

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome), `INV-5` (historique conservé)
- Must not change: noter une bouteille ne touche pas au stock.
- Must not change: un arôme raté reste dans la liste et peut encore être choisi à la main.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-21, 23, INV-5 | Bouteille notée « raté, trop sucré », puis changée en « aimé », lue dans une autre session | « Aimé » dans les deux sessions, une seule note | Test du serveur et navigateur |
| E03-REQ-22 | Arôme avec deux flacons, noté « raté », puis racheté | L'avis vaut pour les trois flacons | Test du serveur |
| E03-REQ-23 | Avis retiré | La bouteille n'a plus d'avis | Test du serveur |
| E03-REQ-24 | Serveur coupé pendant l'enregistrement | Erreur, commentaire toujours à l'écran | Test négatif |
| E03-REQ-25 | Une bouteille aimée, une ratée, une sans avis ; filtre « aimé » | Seule l'aimée s'affiche | Test de l'écran |
| E03-REQ-26 | Bouteille de 50 mL avec 3 mL de A et 3,5 mL de B, refaite | A à 6 % et B à 7 % dans la recette | Test de l'écran |
| E03-REQ-27 | A et B ratés ensemble ; l'IA renvoie A et B avec d'autres parts, puis A, B et C | Le premier est écarté, le second est proposé | Test du serveur |
| E03-REQ-28 | C raté ; l'IA renvoie A et C | Mélange écarté | Test du serveur |
| E03-REQ-29 | Avis « raté, trop sucré », puis demande de mélanges | L'avis et le commentaire sont dans la demande à l'IA | Test du serveur |
| E03-REQ-30 | Deux mélanges proposés : un aimé qui a fini un flacon, un raté qui en a fini un autre | 1 aimé, 1 raté, 1 flacon fini | Test du serveur |
| E03-REQ-31, INV-5 | Trois mélanges proposés, un gardé puis « Tout garder », puis une nouvelle recherche et un redémarrage du serveur | Trois mélanges dans la liste, sans doublon, visibles dans une autre session | Test du serveur et navigateur |
| E03-REQ-32 | Mélange gardé, puis volume de la recette doublé et un flacon vidé | Volumes doublés, manque affiché | Test de l'écran |
| E03-REQ-33 | Mélange gardé choisi | Arômes et dosages dans la recette, nicotine inchangée | Test de l'écran |
| E03-REQ-34 | Un mélange gardé préparé, un autre retiré | Les deux quittent la liste, le troisième reste | Test du serveur |
| INV-3 | Réseau coupé une fois la page ouverte | La recette se calcule toujours | Navigateur |

Verify: noter une vraie bouteille « ratée » sur le téléphone, demander des mélanges sur l'ordinateur et ne plus la voir, puis noter une autre « aimée » et la refaire.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-melanges-et-recettes/epic-melanges-et-recettes.md, section Requirements

## Notes

- Decision: 2026-12-24, validé par Tarek : la liste « À essayer » est ajoutée à cette story et construite en premier.
- Decision: 2026-12-24, choix de Sofia, à confirmer à l'usage : annuler une bouteille supprime aussi son avis.
- Decision: 2026-12-24, choix de Sofia, à confirmer à l'usage : refaire une bouteille reprend ses arômes et leurs dosages, pas son volume ni sa nicotine, qui restent ceux de la recette en cours.
