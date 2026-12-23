---
id: 1
type: story
title: "Mes flacons me suivent partout"
parent: epic-mes-aromes
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17]
okrs: []
invariants: [INV-3, INV-5]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-mes-aromes/epic-mes-aromes.md"]
after: ["1.1"]
refined: true
hitl: true
risk: medium
---

# Mes flacons me suivent partout

## Description

Tarek tient la liste de ses flacons d'arôme et la retrouve sur le téléphone et l'ordinateur.

- **La connexion :** un mot de passe unique protège la liste. La calculette reste utilisable sans se connecter.
- **Les flacons :** Tarek ajoute un flacon plein ou entamé, le corrige ou le supprime. Le reste s'estime à l'œil, en mL.
- **Le rachat :** racheter un arôme crée un nouveau flacon à côté de l'ancien.
- **Les flacons vides :** un arôme fini passe dans les anciens arômes, d'où Tarek peut le racheter.

**Part de Tarek :** choisir le mot de passe, puis régler dans Coolify ce mot de passe et le stockage qui garde les données entre deux déploiements.

## Requirements

- **E02-REQ-01 — Mot de passe:** SI une personne non connectée demande les flacons ou l'historique, ALORS l'appli doit demander le mot de passe à la place des données.
- **E02-REQ-02 — Mot de passe faux:** SI le mot de passe saisi est faux, ALORS l'appli doit refuser la connexion avec un message d'erreur.
- **E02-REQ-03 — Essais limités:** SI 5 mots de passe faux sont saisis en 15 minutes, ALORS l'appli doit refuser tout nouvel essai pendant 15 minutes.
- **E02-REQ-04 — Rester connecté:** QUAND Tarek se connecte sur un appareil, l'appli doit y garder la connexion pendant 90 jours.
- **E02-REQ-05 — Se déconnecter:** QUAND Tarek se déconnecte, l'appli doit redemander le mot de passe sur cet appareil.
- **E02-REQ-06 — Calculette ouverte:** TANT QUE personne n'est connecté, l'appli doit calculer une recette avec un arôme saisi à la main.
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

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome), `INV-5` (historique conservé)
- Must not change: la recette, la bouteille et la saisie d'un arôme à la main.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | Lire et modifier les flacons sans connexion, à l'écran et par un appel direct au serveur | Mot de passe demandé, aucune donnée renvoyée | Test négatif du serveur |
| E02-REQ-02 | Mot de passe faux | Message d'erreur, pas de connexion | Test négatif |
| E02-REQ-03 | 5 essais faux, puis le bon mot de passe ; même essai 15 minutes plus tard | Refus, puis connexion | Test du serveur, horloge simulée |
| E02-REQ-04 | Retour après 89 jours, puis après 91 jours | Connecté, puis mot de passe demandé | Test du serveur, horloge simulée |
| E02-REQ-05 | Déconnexion, puis ouverture de la liste | Mot de passe demandé | Test de l'écran |
| E02-REQ-06, INV-3 | Sans connexion, puis réseau coupé une fois la page ouverte | La recette par défaut donne toujours 66,7 mL | Navigateur |
| E02-REQ-07, 10 | Flacon de 30 mL, dosage 14 %, reste 12 mL | La liste affiche le nom, la marque, 14 %, 12 mL sur 30 mL | Test de l'écran |
| E02-REQ-08 | Flacon de 30 mL sans reste saisi | Reste 30 mL | Test du serveur |
| E02-REQ-09 | Reste de 31 mL sur 30, puis de -1 mL | Erreur, rien n'est enregistré | Test négatif |
| E02-REQ-11 | Flacon ajouté dans un navigateur, liste ouverte dans un autre | Le même flacon apparaît | Navigateur, deux sessions |
| E02-REQ-12 | Reste corrigé de 12 à 8 mL, puis page rechargée | 8 mL | Test de l'écran |
| E02-REQ-13 | Rachat d'un arôme dont le flacon a 8 mL sur 30 | Deux flacons : 8 mL et 30 mL | Test du serveur |
| E02-REQ-14 | Reste mis à 0 avec un autre flacon plein du même arôme, puis sans autre flacon | Rien dans les anciens arômes, puis l'arôme y apparaît | Test du serveur |
| E02-REQ-15 | Suppression demandée puis refusée ; demandée puis confirmée | Le flacon reste, puis disparaît | Test de l'écran |
| E02-REQ-16 | Serveur coupé pendant l'ajout | Erreur, et la saisie reste dans le formulaire | Test négatif |
| E02-REQ-17, INV-5 | Appli arrêtée, reconstruite et relancée avec le même stockage | Les flacons sont toujours là | Image Docker, puis Coolify |

Verify: sur le site en ligne, ajouter un flacon entamé depuis le téléphone, le voir sur l'ordinateur, redéployer, puis le revoir.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-mes-aromes/epic-mes-aromes.md, section Requirements

## Notes

- Decision: 2026-12-23, validé par Tarek : un flacon garde aussi le taux de VG de l'arôme, à 50 % par défaut, visible en mode avancé comme dans la calculette.
- Decision: 2026-12-23, validé par Tarek : la marque est facultative.
