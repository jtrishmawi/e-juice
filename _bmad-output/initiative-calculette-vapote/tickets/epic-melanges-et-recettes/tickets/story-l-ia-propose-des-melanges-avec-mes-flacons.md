---
id: 1
type: story
title: "L'IA propose des mélanges avec mes flacons"
parent: epic-melanges-et-recettes
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20]
okrs: [OKR-2]
invariants: [INV-1, INV-2, INV-3]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-melanges-et-recettes/epic-melanges-et-recettes.md"]
after: ["2.2"]
refined: true
hitl: true
risk: medium
---

# L'IA propose des mélanges avec mes flacons

## Description

L'appli propose des mélanges qui vont ensemble, avec les arômes que Tarek a déjà.

- **Connaître les arômes :** « Remon » ne dit pas son goût. L'IA cherche donc les saveurs de chaque arôme sur le web, une seule fois.
- **Proposer :** Tarek choisit un premier arôme, ou le tire au sort. L'appli propose jusqu'à trois mélanges, avec les dosages et une phrase d'explication.
- **Préparer :** le mélange choisi remplit la recette. La suite ne change pas : verser, confirmer, et le stock baisse.

**Étape de Tarek :** créer un jeton Keyof réservé à cette appli, l'ajouter dans Coolify, et vérifier que le site déployé peut joindre l'API.

## Requirements

- **E03-REQ-01 — Trouver les saveurs:** QUAND Tarek demande des mélanges, l'appli doit chercher sur le web, par l'IA, les saveurs de chaque arôme de sa liste qui n'en a pas encore.
- **E03-REQ-02 — Une seule recherche:** QUAND l'IA trouve les saveurs d'un arôme, l'appli doit les enregistrer pour ne plus les chercher.
- **E03-REQ-03 — Saveurs visibles:** L'appli doit afficher les saveurs enregistrées de chaque arôme.
- **E03-REQ-04 — Saveurs corrigées:** QUAND Tarek corrige les saveurs d'un arôme, l'appli doit enregistrer la correction à la place des saveurs trouvées.
- **E03-REQ-05 — Saveurs inconnues:** SI l'IA ne trouve pas les saveurs d'un arôme, ALORS l'appli doit l'indiquer et laisser cet arôme hors des mélanges.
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

## Invariants & Boundaries

- Binding invariants: `INV-1` (nicotine plafonnée), `INV-2` (mélange faisable), `INV-3` (calculette autonome)
- Must not change: choisir un mélange ne retire rien du stock, seule la confirmation le fait.
- Must not change: un arôme saisi à la main reste possible.

## Verification

Recette de départ : 1 booster à 20 mg/mL, 3 mg/mL, soit 66,7 mL. Arôme A dosé à 12 %, arôme B à 14 %. Les tests utilisent une fausse API Keyof.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01, 02 | Deux demandes de suite avec un arôme sans saveurs | Une seule recherche, saveurs enregistrées | Test du serveur |
| E03-REQ-03, 04 | Saveurs corrigées, page rechargée | La correction s'affiche | Test du serveur et de l'écran |
| E03-REQ-05 | L'IA répond « inconnu » pour un arôme | « Saveurs inconnues », et l'arôme n'est dans aucun mélange | Test négatif |
| E03-REQ-06, 08, 17 | L'IA renvoie cinq mélanges : trois bons, un sans le premier arôme, un avec un arôme absent de la liste | Les trois bons seulement | Test du serveur |
| E03-REQ-07 | Roulette avec un arôme vide, un arôme aux saveurs inconnues et un arôme utilisable | L'arôme utilisable est toujours tiré | Test des modèles |
| E03-REQ-09, 10 | A et B à parts égales | A à 6 % (4,0 mL) et B à 7 % (4,7 mL), avec une phrase | Test des modèles et de l'écran |
| E03-REQ-17 | Parts dont la somme fait 120 % | Mélange écarté | Test négatif |
| E03-REQ-11, INV-2 | Même mélange, reste de 4 mL pour B | Il manque 0,7 mL de B | Test des modèles |
| E03-REQ-12 | Mélange avec un ancien arôme | « À racheter » sur cet arôme | Test de l'écran |
| E03-REQ-13 | Trois mélanges : infaisable, faisable, faisable qui finit un flacon | Ordre : celui qui finit un flacon, le faisable, l'infaisable | Test des modèles |
| E03-REQ-14, INV-1 | Mélange choisi | A et B remplis avec leurs dosages, 3 mg/mL inchangés | Test de l'écran |
| E03-REQ-15, 16, INV-3 | API lente, puis arrêtée | Attente indiquée, puis erreur ; la recette se calcule pendant les deux | Test de l'écran et navigateur |
| E03-REQ-18 | Page et réponses du serveur inspectées | La clé n'y est pas | Test du serveur et navigateur |
| E03-REQ-19 | Demande sans connexion | Refus, aucun appel à l'IA | Test du serveur |
| E03-REQ-20 | Mélange choisi puis confirmé ; même chose avec un dosage modifié | Première bouteille notée comme proposée, la deuxième non | Test du serveur et de l'écran |

Verify: sur le site déployé, demander des mélanges à partir d'un vrai flacon, vérifier que l'explication correspond aux saveurs affichées, puis choisir un mélange et voir la recette remplie.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-melanges-et-recettes/epic-melanges-et-recettes.md, section Requirements

## Notes

- Decision: 2026-12-24, l'API est celle de Keyof, `https://api.lab.keyof.dev`. Elle est joignable seulement par Tailscale, avec un jeton par client.
- Decision: 2026-12-24, l'essai a utilisé l'agent `research`, qui cherche sur le web. Le modèle seul ne connaît pas ces arômes.
- Open question: le conteneur Coolify joint-il l'API par Tailscale. Tarek et Amelia le vérifient au début de la story, avant de coder l'écran.
- Open question: comment créer le jeton Keyof de l'appli, et quels agents il peut appeler. Tarek, qui gère Keyof.
