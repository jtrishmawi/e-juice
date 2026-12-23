---
title: "Mes flacons me suivent partout"
ticket: 1
status: built
interactive: true
review: "medium"
baseline_revision: "2ccefbaf7a0a8a6fc9174e9a9fa129abcb83e604"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (95 tests) et `pnpm build` passent. « Serveur » renvoie à `src/server/api.test.ts` (vraies routes, vraie base temporaire, horloge simulée), « écran » à `src/components/vials.test.tsx` (faux serveur). « Navigateur » : essayé sur `pnpm dev`.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E02-REQ-01 | `src/server/http.ts`, `requireSession` | Serveur « refuses everything without the password » ; écran « asks for the password first » ; appels directs avec `curl` | 401 sur les 5 routes, aucune donnée ; l'écran demande le mot de passe |
| E02-REQ-02 | `src/server/session.ts`, `login` | Serveur « refuses a wrong password » ; navigateur | « Mot de passe incorrect. », pas de connexion |
| E02-REQ-03 | `src/server/session.ts`, `isBlocked` | Serveur « blocks for 15 minutes after 5 wrong passwords » | Bon mot de passe refusé, puis accepté 15 minutes après le 5e essai |
| E02-REQ-04 | `src/server/session.ts`, `SESSION_DURATION` | Serveur « keeps a device connected for 90 days » | 89 jours : connecté ; 91 jours : 401 |
| E02-REQ-05 | `src/server/session.ts`, `logout` | Serveur « disconnects one device only » ; écran « forgets the vials when disconnecting » | Mot de passe redemandé sur cet appareil seulement |
| E02-REQ-06 | `src/components/home-tabs.tsx` | Écran « needs neither the server nor a password for the recipe » ; navigateur | 66,7 mL sans connexion |
| E02-REQ-07 | `src/components/vial-form.tsx`, `src/server/vials.ts` | Écran « adds a started vial, or a full one » ; navigateur | Flacon enregistré avec toutes ses valeurs |
| E02-REQ-08 | `src/models/Vial.ts`, `vialSchema` | Serveur « takes a new vial as full, with 50 % of VG » | Reste égal à la taille |
| E02-REQ-09 | `src/models/Vial.ts`, `vialSchema` | Serveur « refuses values that make no sense » ; navigateur (31 sur 30) | Refus de 31 et de -1, rien d'enregistré |
| E02-REQ-10 | `src/components/vials.tsx` | Écran « lists what is left of each vial » ; navigateur | « Reste : 12 mL sur 30 mL », « Dosage : 14 % », nom et marque |
| E02-REQ-11 | `src/server/vials.ts`, `listVials` | Serveur « shows the same vials on every device » ; navigateur et `curl` comme deuxième session | Même flacon des deux côtés |
| E02-REQ-12 | `src/server/vials.ts`, `updateVial` | Serveur « changes one vial only » ; navigateur, page rechargée | 12 mL corrigés à 8 mL |
| E02-REQ-13 | `src/server/vials.ts`, `buyVialAgain` | Serveur « buys a flavor again as a separate full vial » ; navigateur | Deux flacons : 8 mL et 30 mL |
| E02-REQ-14 | `src/models/Vial.ts`, `sortVials` | `src/models/Vial.test.ts` ; écran « keeps a flavor that ran out, to buy it again » ; navigateur | Absent s'il reste un autre flacon plein, sinon présent et rachetable |
| E02-REQ-15 | `src/components/vials.tsx`, `confirmDelete` | Écran « deletes a vial only once confirmed » ; navigateur | Annuler garde le flacon, confirmer le retire |
| E02-REQ-16 | `src/hooks/use-vials.ts`, `change` | Écran « keeps the input when the server does not answer » ; navigateur, serveur arrêté | Message d'erreur, saisie intacte |
| E02-REQ-17 | `src/server/database.ts`, `Dockerfile` | Deux images Docker différentes l'une après l'autre avec le même volume | Flacon et connexion conservés. NOT VERIFIED sur Coolify |
| INV-3 | Page statique, onglets sur la même page | Navigateur, serveur arrêté une fois la page ouverte | 66,7 mL. NOT VERIFIED avec le réseau du téléphone coupé |
| INV-5 | `src/server/database.ts`, `MIGRATIONS` | Même essai Docker | L'historique arrive avec la story 2.2 |

## Choix faits

- Ruling: SQLite intégré à Node, dans un seul fichier. Aucune dépendance et aucun service à héberger en plus.
- Ruling: le blocage après 5 essais vaut pour tout le monde, car l'adresse d'un visiteur se falsifie. Un inconnu peut donc empêcher une nouvelle connexion ; les appareils déjà connectés ne sont pas touchés.
- Ruling: changer le mot de passe déconnecte tous les appareils.
- Ruling: la liste est dans un onglet et non sur une autre page, pour garder la recette en cours et rester utilisable sans réseau.
- Ruling: un arôme est reconnu à son nom et à sa marque, sans tenir compte des majuscules.
- Ruling: les anciens arômes n'ont pas de bouton « Supprimer ».

## Review

- Niveau : medium, un relecteur indépendant, sécurité et accessibilité comprises. Aucun défaut trouvé dans le serveur.
- Corrigé, avec un test chacun : réponse perdue annoncée comme non enregistrée ; suppression annulable alors qu'elle est en cours ; formulaire fermé par la fin d'un autre enregistrement ; session expirée pendant une suppression ; connexion acceptée sans que la liste arrive ; flacon supprimé ailleurs et toujours affiché.
- Limite connue : après une réponse perdue, la liste est rechargée, mais rien n'empêche de réessayer et de créer un doublon.
- Non traité : aucun essai sur un vrai téléphone ni avec un lecteur d'écran. Pas de sauvegarde de la base, hors du périmètre.
