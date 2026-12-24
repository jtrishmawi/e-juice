---
type: epic
title: "Mélanges et recettes"
parent: initiative-calculette-vapote
covers: [CAP-5, CAP-6]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-3, INV-5]
sources: ["_bmad-output/initiative-calculette-vapote/prd-calculette-vapote/prd-calculette-vapote.md"]
companions: []
after: []
refined: true
risk: medium
---

# Mélanges et recettes

## Description

E03 du PRD. Cet epic livre des mélanges proposés par l'IA à partir des flacons de Tarek, puis les avis « aimé » ou « raté » sur les bouteilles et sur les arômes. L'IA tourne sur le m5, derrière l'API Keyof.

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
- **INV-5 — Historique conservé :** SI Tarek change d'appareil, ALORS l'appli doit lui rendre tout son historique.

## Requirements

**Saveurs**

- **E03-REQ-01 — Trouver les saveurs:** QUAND Tarek demande des mélanges, l'appli doit chercher sur le web, par l'IA, les saveurs de chaque arôme de sa liste qui n'en a pas encore.
- **E03-REQ-02 — Une seule recherche:** QUAND l'IA trouve les saveurs d'un arôme, l'appli doit les enregistrer pour ne plus les chercher.
- **E03-REQ-03 — Saveurs visibles:** L'appli doit afficher les saveurs enregistrées de chaque arôme.
- **E03-REQ-04 — Saveurs corrigées:** QUAND Tarek corrige les saveurs d'un arôme, l'appli doit enregistrer la correction à la place des saveurs trouvées.
- **E03-REQ-05 — Saveurs inconnues:** SI l'IA ne trouve pas les saveurs d'un arôme, ALORS l'appli doit l'indiquer et laisser cet arôme hors des mélanges.

**Mélanges**

- **E03-REQ-06 — Proposer:** QUAND Tarek demande des mélanges à partir d'un premier arôme, l'appli doit proposer jusqu'à trois mélanges qui contiennent cet arôme.
- **E03-REQ-07 — Roulette:** QUAND Tarek lance la roulette, l'appli doit tirer au sort le premier arôme parmi ceux qui ont un reste et des saveurs connues.
- **E03-REQ-08 — Taille du mélange:** L'appli doit proposer des mélanges de deux ou trois arômes différents, tous dans la liste ou dans les anciens arômes de Tarek.
- **E03-REQ-09 — Dosage:** L'appli doit doser chaque arôme d'un mélange à sa part choisie par l'IA multipliée par son dosage conseillé, avec des parts dont la somme fait 100 %.
- **E03-REQ-10 — Présenter:** L'appli doit afficher pour chaque mélange ses arômes, leur dosage en %, leur volume en mL et une phrase qui explique l'accord.
- **E03-REQ-11 — Ce qui manque:** SI les flacons ne suffisent pas pour un mélange au volume de la recette, ALORS l'appli doit afficher la quantité manquante de chaque arôme en mL.
- **E03-REQ-12 — Ancien arôme:** QUAND un mélange contient un ancien arôme, l'appli doit le signaler comme arôme à racheter.
- **E03-REQ-13 — Finir ses fonds:** L'appli doit classer les mélanges faisables en premier, et parmi eux ceux qui finissent le plus de flacons.
- **E03-REQ-14 — Choisir:** QUAND Tarek choisit un mélange, l'appli doit remplir la recette avec ses arômes et leurs dosages, sans changer la nicotine demandée.
- **E03-REQ-15 — Attente:** TANT QUE l'IA travaille, l'appli doit l'indiquer en laissant la recette utilisable.
- **E03-REQ-16 — IA absente:** SI l'API Keyof ne répond pas, ALORS l'appli doit afficher une erreur à la place des mélanges.
- **E03-REQ-17 — Réponse inutilisable:** SI l'IA renvoie un mélange qui ne respecte pas E03-REQ-06, E03-REQ-08 ou E03-REQ-09, ALORS l'appli doit écarter ce mélange.
- **E03-REQ-18 — Clé protégée:** L'appli ne doit jamais envoyer la clé de l'API Keyof au navigateur.
- **E03-REQ-19 — Connexion demandée:** SI une personne non connectée demande des mélanges, ALORS l'appli doit refuser sans appeler l'IA.
- **E03-REQ-20 (OKR-2, OKR-3) — Origine:** QUAND Tarek confirme une bouteille dont les arômes et les dosages sont ceux d'un mélange proposé, l'appli doit enregistrer que cette bouteille vient d'une proposition.

**Avis**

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

**À essayer**

- **E03-REQ-31 — Garder un mélange:** QUAND Tarek garde un mélange proposé, ou tous les mélanges affichés d'un coup, l'appli doit les enregistrer sur le serveur dans sa liste « À essayer », une seule fois chacun.
- **E03-REQ-32 — Liste à essayer:** L'appli doit afficher pour chaque mélange gardé ce que demandent E03-REQ-10, E03-REQ-11 et E03-REQ-12, recalculé avec le volume de la recette et les flacons du moment.
- **E03-REQ-33 — Choisir un mélange gardé:** QUAND Tarek choisit un mélange gardé, l'appli doit remplir la recette comme dans E03-REQ-14.
- **E03-REQ-34 — Ranger:** QUAND Tarek confirme une bouteille faite d'un mélange gardé, ou retire ce mélange, l'appli doit l'enlever de la liste « À essayer ».

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | L'IA propose des mélanges avec mes flacons, et j'en prépare un | E03-REQ-01 à E03-REQ-20 | INV-1, INV-2, INV-3 | OKR-2 |
| **S2** | Je garde des mélanges à essayer, je note mes bouteilles et mes arômes, et les ratés ne reviennent plus | E03-REQ-21 à E03-REQ-34 | INV-3, INV-5 | OKR-2, OKR-3 |

## Done when

- Tarek prépare un mélange proposé à partir de ses vrais flacons, sur le site déployé.
- Un mélange raté et un arôme raté n'apparaissent plus dans les propositions.
- Une bouteille aimée se retrouve et se refait depuis l'autre appareil (INV-5).
- M5 éteint, la recette se calcule toujours (INV-3).
- Le bilan compte les mélanges aimés et les flacons finis (OKR-2, OKR-3).

## Boundaries

- Non-goal: proposer des arômes que Tarek n'a jamais eus, remis à plus tard dans le PRD.
- Non-goal: demander à Tarek d'étiqueter ses arômes. Corriger des saveurs reste facultatif.
- Non-goal: tirer au sort tous les arômes d'un mélange.
- Non-goal: remplacer l'API Keyof si le site devient public (OQ-4).
- Non-goal: animer la bouteille ; owner: epic-bouteille-vivante.
- Touch point: API Keyof sur le m5 — recherche des saveurs et accords ; Tarek en gère les jetons.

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
- Decision: 2026-12-24, Tarek n'a jamais fait de mélange, et laisse Sofia décider des quantités et des arômes.
- Decision: 2026-12-24, Tarek : « raté » veut dire « j'aime pas ». Tarek veut noter les recettes et les arômes.
- Decision: 2026-12-24, essai OQ-1 sur le m5 avec six arômes de la marque de Tarek ou de son fabricant, choisis par Sofia et non pris dans la liste de Tarek. Sans recherche web, le modèle ne connaît aucun des six et invente quand même des raisons. L'agent `research` de Keyof trouve les saveurs des six avec leurs sources, et ses trois mélanges s'appuient dessus.
- Decision: 2026-12-24, validé par Tarek : deux ou trois arômes par mélange, et jusqu'à trois propositions à la fois.
- Decision: 2026-12-24, validé par Tarek : l'IA choisit les parts, et l'appli calcule les dosages. À parts égales, un arôme à 12 % et un autre à 14 % donnent 6 % et 7 %.
- Decision: 2026-12-24, validé par Tarek : un arôme aux saveurs inconnues reste hors des mélanges, car l'essai montre que l'IA invente alors ses raisons.
- Decision: 2026-12-24, choix de Sofia, à confirmer à l'usage : un avis « raté » sur une bouteille à un seul arôme ne note pas l'arôme lui-même. Les deux avis sont séparés.
- Decision: 2026-12-24, choix de Sofia, à confirmer à l'usage : annuler une bouteille supprime aussi son avis.
- Decision: 2026-12-24, S1 passe en premier, car l'accès au m5 depuis le site déployé est le point le plus risqué. S2 en a besoin pour écarter les ratés.
- Decision: 2026-12-24, demande de Tarek après le premier essai sur le site : « je peux les sauvegarder tous pour plus tard ? ». Validé par Tarek : une liste « À essayer », ajoutée à S2.
- Decision: 2026-12-24, pas de PRD, d'UX ni d'architecture propres à cet epic : projet personnel.
