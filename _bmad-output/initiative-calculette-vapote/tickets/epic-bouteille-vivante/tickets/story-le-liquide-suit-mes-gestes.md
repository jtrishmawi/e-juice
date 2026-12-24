---
id: 2
type: story
title: "Le liquide suit mes gestes"
parent: epic-bouteille-vivante
covers: [E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-38, E04-REQ-39]
okrs: [OKR-1]
invariants: [INV-3]
context: ["_bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/epic-bouteille-vivante.md", "_bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html"]
after: [1]
refined: false
hitl: true
risk: low
---

# Le liquide suit mes gestes

## Description

Le liquide de la bouteille réagit aux gestes de Tarek.

- **Au doigt ou à la souris :** Tarek penche la bouteille, comme dans la maquette. Il la lâche, elle se redresse et le liquide ballotte.
- **Avec le téléphone :** le liquide reste horizontal quand le téléphone penche, et fait des bulles quand Tarek le secoue. La maquette ne pouvait pas le montrer.
- **Les dosages d'abord :** quand le téléphone ne bouge plus, le liquide revient aux repères, même si le téléphone est tenu penché.
- **Le rôle de Tarek :** il essaie l'inclinaison sur son Galaxy S25 Ultra, une fois la story en ligne.

## Requirements

- **E04-REQ-21 — Pencher au doigt:** QUAND Tarek fait glisser la bouteille sur le côté, au doigt ou à la souris, l'appli doit pencher la bouteille, de 30° au plus.
- **E04-REQ-22 — Surface horizontale:** TANT QUE la bouteille penche, l'appli doit ramener la surface du liquide à l'horizontale.
- **E04-REQ-23 — Relâcher:** QUAND Tarek lâche la bouteille, l'appli doit la redresser avec un ballottement du liquide.
- **E04-REQ-24 — Incliner le téléphone:** QUAND Tarek incline son téléphone sur le côté, l'appli doit garder la surface du liquide horizontale par rapport au sol, jusqu'à 30° d'inclinaison.
- **E04-REQ-25 — Secouer le téléphone:** QUAND l'accélération du téléphone, sans la pesanteur, dépasse 15 m/s², l'appli doit remuer le liquide avec des bulles.
- **E04-REQ-26 — Couches dans l'ordre:** TANT QUE le liquide remue, l'appli doit garder les couches dans l'ordre de versement.
- **E04-REQ-27 (OKR-1) — Téléphone tenu penché:** QUAND l'inclinaison du téléphone varie de moins de 3° pendant 2 secondes, l'appli doit ramener le liquide aux niveaux calculés, quelle que soit cette inclinaison.
- **E04-REQ-28 — Sans capteur:** SI l'appareil ne donne pas son inclinaison, ALORS l'appli doit garder les autres effets sans afficher d'erreur.
- **E04-REQ-29 — Défilement:** QUAND Tarek fait glisser son doigt de haut en bas sur la bouteille, l'appli doit faire défiler la page.
- **E04-REQ-38 — Textes lisibles:** TANT QUE la bouteille penche, l'appli doit garder lisibles les textes de la liste « Où s'arrêter ».
- **E04-REQ-39 — Main qui tremble:** SI l'inclinaison du téléphone varie de moins de 3°, ALORS l'appli ne doit pas compter ce mouvement comme un geste.

## Invariants & Boundaries

- Binding invariants: `INV-3` (calculette autonome)
- Must not change: le retour au calme, la bouteille immobile avec les animations réduites et le dessin de secours, livrés par la story 1. Ils valent aussi pour les gestes.
- Les gestes sont un plaisir : aucune information ni action de l'appli n'en dépend.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-21, E04-REQ-22, E04-REQ-23 | Glisser sur le côté, tenir, puis lâcher | Bouteille penchée, surface horizontale, puis ballottement et retour aux repères | Navigateur, comparé à la maquette |
| E04-REQ-24 | Téléphone penché de 20° à gauche, puis à droite | La surface reste horizontale par rapport au sol, dans le bon sens | Capteur simulé dans Chrome, puis S25 Ultra |
| E04-REQ-25, E04-REQ-26 | Secousse | Bulles et vagues, couches toujours dans l'ordre | Capteur simulé, puis S25 Ultra |
| E04-REQ-27, E04-REQ-39 | Téléphone tenu à 20°, avec un tremblement simulé de 1° | Liquide revenu aux niveaux calculés, puis plus aucun mouvement | Test avec des mesures simulées, puis S25 Ultra |
| E04-REQ-38 | Bouteille penchée de 30° vers la liste | Textes lisibles, seuls les traits peuvent s'effacer | Navigateur, à 375 px |
| E04-REQ-28 | Capteur absent ou refusé | Aucune erreur, la bouteille se penche encore au doigt | Navigateur |
| E04-REQ-29 | Glissement vertical commencé sur la bouteille | La page défile, la bouteille ne penche pas | Navigateur, écran tactile simulé |
| Story 1 | Animations réduites, puis glisser et incliner | La bouteille ne bouge pas | Navigateur |

Verify: sur le Galaxy S25 Ultra, Tarek penche puis secoue son téléphone, le liquide suit, puis revient aux repères quand le téléphone ne bouge plus.

## References

- parent — _bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/epic-bouteille-vivante.md, section Requirements
- design — _bmad-output/initiative-calculette-vapote/tickets/epic-bouteille-vivante/maquette-bouteille.html
