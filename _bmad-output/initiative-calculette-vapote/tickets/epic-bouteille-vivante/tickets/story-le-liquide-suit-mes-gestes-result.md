---
title: "Le liquide suit mes gestes"
ticket: 2
status: done
interactive: true
review: "medium"
baseline_revision: "04be501b213a34e0f9e6e161140111843666cbee"
---

## Verification & AC Proof

`pnpm lint`, `pnpm test` (297 tests) et `pnpm build` passent. Les cas « navigateur » ont été essayés sur le serveur de développement, à 375 px, dans le navigateur intégré de l'ordinateur. Le capteur du téléphone y était simulé. Les essais du capteur datent d'avant les corrections de la relecture. Après elles, la bouteille penchée, pleine puis vide, a été réessayée. Le 24/12/2026, Tarek a validé dans l'ensemble l'essai sur son Galaxy S25 Ultra, sur le site en ligne.

| ID | Implementation | Test | Résultat observé |
| --- | --- | --- | --- |
| E04-REQ-21 | `bottle/gestures.ts`, `bottle/motion.ts` | « leans with the finger, by 30 degrees at most, then lets go » ; navigateur, glisser à la souris | Penche des deux côtés |
| E04-REQ-22 | `bottle/motion.ts`, `bottle/shader.ts` | « leans by %i degrees with a level surface » ; navigateur | Surface horizontale des deux côtés |
| E04-REQ-23 | `bottle/motion.ts` | « stands up again when released, and sloshes for a while » ; navigateur | Ballottement, puis plus aucun mouvement |
| E04-REQ-24 | `getPhoneAngle` (`bottle/gestures.ts`) | « finds that the phone leans by %i degrees », « follows the page when it turns with the phone » ; navigateur, 20° à droite puis à gauche | Bon sens avec le capteur simulé ; validé par Tarek (S25 Ultra) |
| E04-REQ-25 | `bottle/gestures.ts` | « tells a shake above 15 m/s², without gravity » ; navigateur, 18 m/s² | Bulles et vagues ; validé par Tarek (S25 Ultra) |
| E04-REQ-26 | `bottle/shader.ts` | « stirs when shaken, then calms down within 5 seconds » ; navigateur | Couches dans l'ordre |
| E04-REQ-27 | `createTiltFilter` (`bottle/gestures.ts`) | « gives the angle while it moves, then 0 after 2 seconds » ; navigateur, 20° avec 1° de tremblement | Niveaux revenus, 0 image dessinée ensuite ; validé par Tarek (S25 Ultra) |
| E04-REQ-28 | `bottle/gestures.ts` | « does nothing without a sensor » ; navigateur de l'ordinateur, sans capteur | Le glisser marche |
| E04-REQ-29 | `bottle/gestures.ts`, `bottle.tsx` | « leaves the page scroll from top to bottom » ; `touch-action` lu dans le navigateur, événements tactiles simulés | La bouteille ne penche pas ; validé par Tarek (S25 Ultra) |
| E04-REQ-38 | `bottle.tsx` | Navigateur, 30° vers la liste, 375 px, clair et sombre | Textes lisibles, traits effacés |
| E04-REQ-39 | `createTiltFilter` (`bottle/gestures.ts`) | « ignores a hand that trembles, at any angle » ; images comptées dans le navigateur | 0 image dessinée |
| Story 1, calme | `bottle/motion.ts` | Tests de `motion.test.ts` ; images comptées dans le navigateur | Moins de 5 s après chaque geste |
| Story 1, animations réduites | `bottle/use-bottle-animation.ts` | « does not follow gestures when the device asks for less motion » | Immobile ; réglage réel de l'appareil NOT VERIFIED |
| Story 1, dessin de secours | `bottle/use-bottle-animation.ts` | « leans with the finger, and stops if the drawing does » | Redressée et immobile |
| INV-3 | `bottle/gestures.ts` | Lecture du code | Aucun appel au réseau |

## Choix faits

- Ruling: quand le téléphone penche, seul le liquide bouge. La bouteille reste droite, et les repères et les traits restent justes.
- Ruling: la bouteille penchée passe derrière un voile qui s'estompe, au lieu d'effacer toute la liste comme dans la maquette.
- Ruling: les inclinaisons du doigt et du téléphone s'ajoutent, 30° au plus en tout pour la surface.
- Ruling: téléphone de nouveau stable, le liquide revient sans ballotter. Les 2 secondes d'attente comptent dans les 5 secondes de calme.
- Ruling: sur iPhone, le capteur demande une autorisation que l'appli ne réclame pas. Seul le glisser y marche.

## Review

Niveau `medium`, un relecteur indépendant, toute la modification couverte. Trois constats, tous corrigés :

- moyen : une bouteille vide montrait un coin de liquide quand elle penchait ;
- mineur : le zoom à deux doigts ne marchait plus depuis la bouteille ;
- mineur : le sens d'une secousse ignorait l'orientation de l'écran.

Aucun constat rejeté. Avant la relecture, l'essai au navigateur avait montré qu'un appui dont la fin se perdait hors de la bouteille bloquait les gestes suivants. C'est corrigé et testé.
