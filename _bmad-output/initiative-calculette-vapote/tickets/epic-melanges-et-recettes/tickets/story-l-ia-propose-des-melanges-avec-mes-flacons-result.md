---
title: "L'IA propose des mélanges avec mes flacons"
ticket: 1
status: built
interactive: true
review: "medium"
baseline_revision: "5f7342111c569ed8e79a22f29aba506fd25d107f"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (201 tests) et `pnpm build` passent. Les cas « navigateur » ont été essayés sur la version de production locale avec une fausse API Keyof, avant les corrections de la relecture, qui sont couvertes par les tests.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E03-REQ-01, 02 | `src/server/mixes.ts`, `tastes.ts` | `mixes.test.ts` « searches the tastes of a flavor once » | Une recherche pour deux demandes |
| E03-REQ-03, 04 | `src/components/vials.tsx`, `vial-form.tsx` | « uses corrected tastes… », « shows the tastes of a flavor, and corrects them » | Correction gardée après redémarrage et après un changement de nom |
| E03-REQ-05 | `src/server/mixes.ts`, `mix-card.tsx` | « leaves out a flavor whose tastes it does not find » ; navigateur | Arôme nommé et hors des mélanges |
| E03-REQ-06, 08, 17 | `src/models/Mix.ts`, `readMixes` | « leaves out the mixes that break the rules », « keeps the good items… » | Trois bons mélanges sur cinq |
| E03-REQ-07 | `src/models/Mix.ts`, `drawFlavor` | `Mix.test.ts` « only draws what is left and has known tastes » | Toujours l'arôme utilisable |
| E03-REQ-09, 10 | `src/models/Mix.ts`, `doseMixes` | `Mix.test.ts`, `vials.test.tsx` ; navigateur, 375 px | 6 % (4,0 mL) et 7 % (4,7 mL), avec une phrase |
| E03-REQ-11, INV-2 | `doseMixes` | « says how much is missing » ; navigateur | Il manque 0,7 mL |
| E03-REQ-12 | `src/components/mix-card.tsx` | « shows what is missing and what to buy again, last » ; navigateur | « à racheter » |
| E03-REQ-13 | `doseMixes` | « puts first what can be made, and what finishes vials » ; navigateur | Ordre attendu |
| E03-REQ-14, INV-1 | `src/components/calculator.tsx`, `pickMix` | « fills the recipe with the chosen mix, and takes nothing » ; navigateur | Recette remplie, 3 mg/mL inchangés |
| E03-REQ-15, 16, INV-3 | `src/hooks/use-mixes.ts`, `src/server/keyof.ts` | « says so, then shows the error, and the recipe works » ; navigateur, fausse API arrêtée | Attente, puis erreur, recette utilisable |
| E03-REQ-18 | `src/server/keyof.ts` | « never sends the token to the browser » ; fichiers envoyés au navigateur inspectés | Jeton absent |
| E03-REQ-19 | `src/app/api/mixes/route.ts` | « refuses without the password, and asks the AI nothing » ; navigateur | 401, aucun appel |
| E03-REQ-20 | `bottle-card.tsx`, colonne `is_proposed` | « notes that a bottle was proposed, unless it was changed » | Première bouteille notée, la deuxième non |
| Verify | Site déployé, vraie IA | Tarek | NOT VERIFIED : jeton à activer, accès du conteneur à l'API à vérifier |

## Choix faits

- Ruling: la recherche tourne sur le serveur et l'écran la suit. Elle dure des minutes. Elle est perdue si le serveur redémarre, et l'écran le dit.
- Ruling: une seule recherche à la fois, car il y a un seul utilisateur.
- Ruling: une bouteille est « proposée » si elle vient du bouton « Choisir ce mélange » et n'a pas changé. Le même mélange saisi à la main n'est pas noté.
- Ruling: un arôme oublié par l'IA dans sa réponse est noté « inconnu », sinon il serait cherché à chaque demande.
- Ruling: un arôme renommé garde ses saveurs, qui sont visibles dans le formulaire.
- Ruling: l'adresse de l'API se règle avec `KEYOF_API_URL`, car le conteneur peut ne pas joindre l'adresse par défaut.

## Review

- Niveau : medium, un relecteur indépendant. Aucun défaut critique.
- Corrigé : un élément mal formé faisait perdre toute la réponse ; saveurs perdues au changement de nom ; arôme oublié par l'IA cherché sans fin ; recherche en échec qui bloquait des mélanges possibles ; accolade avant le JSON ; texte du formulaire pour un arôme introuvable ; ancienne erreur réaffichée au chargement.
- Écarté : un mélange peut être classé faisable alors que la recette le refuse, à une nicotine très élevée. La recette affiche déjà l'erreur.
- Non traité : aucun essai avec un lecteur d'écran, ni sur un vrai téléphone.
