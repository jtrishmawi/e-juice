# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is pnpm (see `pnpm-lock.yaml`). pnpm settings live in `pnpm-workspace.yaml`; pnpm no longer reads the `pnpm` field in `package.json`.

- `pnpm dev` - Next.js dev server (http://localhost:3000)
- `pnpm build` - production build, also typechecks but does not lint
- `pnpm start` - serve the production build
- `pnpm lint` - ESLint (flat config in `eslint.config.mjs`)

Deployed on Coolify through the `Dockerfile` (Node 26). Keep its pnpm version on the same major as local pnpm: pnpm 9 rejects `pnpm-workspace.yaml` without a `packages` field.

The server needs `APP_PASSWORD` (see `.env.example`; `.env.local` in development) and, in the image, persistent storage mounted on `/app/data`. Without the first nobody can connect; without the second every deployment loses the vials. `KEYOF_TOKEN` (and `KEYOF_API_URL`, if the default address cannot be reached) is only needed for the mixes. The calculator needs none of them.

Held back on purpose: ESLint 9 (the React, import and jsx-a11y plugins do not accept 10) and TypeScript 6.0 (`typescript-eslint` requires <6.1).

- `pnpm test` - Vitest, once (`pnpm test:watch` to watch). Single file: `pnpm test src/models/Batch.test.ts`; single test: add `-t "name"`

Tests sit next to the code as `*.test.ts(x)`. They run in Node; component tests opt into jsdom with a `// @vitest-environment jsdom` first line. They do not check styling, so verify visual changes in the browser via `pnpm dev`.

`.forgejo/workflows/ci.yml` runs lint, tests and build on every PR. Renovate automerges minor and patch updates once it is green, so anything not covered there can reach `master` unreviewed.

## Architecture

A single-page Next.js 16 (App Router, React 19) app, UI in French. It is a calculator for mixing e-liquid ("liquide de cigarette electronique"): given a target nicotine, a number of 10 mL boosters, a bottle size, base VG/PG ratio, and flavor dosages, it proposes a total volume and computes how much of each ingredient to pour, in mL and grams.

Data flow:

1. `src/app/page.tsx` renders `<HomeTabs />` (`src/components/home-tabs.tsx`): the "Recette" tab holds `<Calculator />`, the "Mes arômes" tab holds `<Vials />`. The page is static and both tabs stay mounted, so that the calculator works without network, server or password. Keep it that way.
2. `calculator.tsx` holds the form in react-hook-form, validated by a zod v4 schema (`zod/v4`, via `@hookform/resolvers`). Inputs hold text, which the schema turns into numbers (blank is missing, not 0). On every render it parses the watched values and calls `Recipe(data)`. `batch_volume` stays blank while the proposed volume is used, so that the calculation keeps the exact value instead of the displayed one. There is a "Mode avance / Mode simple" toggle that shows the base and booster fieldsets and the per-flavor VG% input.
3. `src/models/` is the pure calculation layer, with no React imports:
   - `Recipe.ts` is the entry point. `Recipe(data)` picks the volume (the boosters used up, or the bottle size without nicotine), then returns either an `error` or the batch, its pouring steps (flavors, booster, base, with cumulative weight) and warnings.
   - `Batch.ts` computes the quantities for a given volume. `Batch(data)` builds a `BatchInstance`, which creates one `Boost`, one `Flavor` per flavor, and a `Base` sized to fill the remainder: `batch_volume - (flavors + boost)`. It returns a plain object (`volume`, `weight`, `base`, `boost`, `flavors`) that `BatchType` is derived from.
   - `Liquid.ts` holds the shared math: `volume` and `weight` getters with PG/VG splits, where PG is always whatever VG leaves. Models keep exact values; only the display rounds, with `formatDecimal` (`src/lib/utils.ts`). `Base`, `Boost` and `Flavor` extend it and only differ in how their volume is computed.
   - `constants.ts` holds the density factors `VG = 1.249` and `PG = 1.0361`, used to turn volumes into weights.
   - `graduations.ts` places a level on the bottle's marks, one every 10 mL ("juste avant 10", "entre 60 et 70").
4. `src/components/bottle.tsx` is a purely presentational bottle visualization, to the scale of the chosen bottle: a drawing hidden from screen readers, its marks, and the list of levels to stop at, each linked to its layer by a line. It is rendered by `calculator.tsx` with the current result, next to `recipe-card.tsx` (the pouring table and warnings). In `src/components/bottle/`:
   - `motion.ts` holds the movements without any drawing, so tests can play them: the first recipe is poured, later ones slide from what is shown. It is advanced by elapsed time and says when it rests, as nothing is drawn then.
   - `gestures.ts` turns the finger, the mouse and the phone's motion sensor into an angle or a shake, which `motion.ts` plays. The thresholds are at its top. A phone held still, at any angle, brings the levels back. The sensor needs HTTPS: try it on the deployed site. Nothing may depend on a gesture.
   - `renderer.ts` and `shader.ts` draw a frame with plain WebGL 2 (no library). `use-bottle-animation.ts` ties them to the page: only while the bottle can be seen, and gives up for good when WebGL fails, stops, or takes more than 2 seconds.
   - `still-bottle.tsx` (SVG) replaces it then, and with reduced motion. The recipe never waits for the drawing.
   - `geometry.ts` holds the scale that the shader, the SVG, the marks and the lines (`use-label-layout.ts`) share: change them together.
5. `src/hooks/use-bottle-sizes.ts` keeps the user's bottle sizes in `localStorage`; `bottle-size-field.tsx` lets them pick or add one.
6. The vials (opened or full containers of flavor) and the confirmed bottles are kept on the server, behind a single password:
   - `src/models/Vial.ts` and `src/models/Bottle.ts` hold the zod schemas shared by the screens and the server; `sortVials` separates what is left from the past flavors.
   - `src/models/Stock.ts` compares a recipe with the vials (`checkStock`: what is missing, the volume that can be made, the flavors to use instead) and says which vials a bottle empties (`withdraw`). A flavor is recognized by its name and brand (`getFlavorKey`). In the form, `flavors[].stock` is the flavor picked from the list, or `null` when it was typed; only the first kind touches the stock.
   - `src/server/` is server only: `database.ts` (built-in `node:sqlite`, one file, opened on first use because the build has none; add migrations at the end, never edit one), `session.ts` (password, 90-day sessions, 15-minute block after 5 failures), `vials.ts` and `bottles.ts` (queries; a bottle and what it takes from the stock are saved together, once per `key` chosen by the browser, so that a confirmation can be sent again) and `http.ts` (`requireSession`, which every route except the login must call first).
   - `src/app/api/` holds the routes. Every change answers with all that is kept (`sendStock` in `http.ts`). `src/server/api.test.ts` calls them against a real temporary database.
   - `src/hooks/use-stock.ts` is the client side, called once in `home-tabs.tsx` for both tabs. `flavor-select.tsx` and `bottle-card.tsx` (shortages, confirmation) belong to the recipe and must never prevent it from calculating; `vials.tsx`, `vial-form.tsx`, `bottle-history.tsx` and `login-form.tsx` are the "Mes arômes" screens.
7. The mixes are proposed by the AI (the `research` agent of the private Keyof API) from the tastes of the flavors:
   - `src/models/Mix.ts` keeps the rules out of the AI's hands: `readMixes` drops the answers that break them, `doseMixes` turns shares into dosages, volumes and shortages, and sorts, `drawFlavor` picks the first flavor at random, `isSameMix` tells whether a bottle comes from a proposal.
   - `src/server/keyof.ts` starts a run and polls it; the token never leaves it. `src/server/mixes.ts` first searches the missing tastes (saved per flavor by `tastes.ts`, blank when not found, searched once), then asks for the mixes. It takes minutes, so `POST /api/mixes` answers at once and the search stays in memory, one at a time; `GET` follows it.
   - `src/hooks/use-mixes.ts` polls it, apart from the queue of stock changes. `mix-card.tsx` shows the mixes to the volume of the recipe; choosing one only fills the form. `src/server/mixes.test.ts` runs all of it against a fake Keyof API.
8. What was liked, and what to try later (`src/server/ratings.test.ts`):
   - `src/models/Rating.ts`: a bottle or a flavor is "liked" or "failed", with an optional comment. The rating of a bottle is a part of it and goes away with it; the one of a flavor is saved by flavor key, so it holds for every vial. `listFailures` (`Mix.ts`) gives what must not be proposed again (the exact flavors of a failed bottle, any mix with a failed flavor), applied to the answer of the AI and to the mixes on screen; `src/server/mixes.ts` also tells the AI every rating. The history keeps the names it was written with; `ingredients[].renamed` gives what the vial is called now, so that a failed mix is still recognized.
   - `src/server/kept-mixes.ts` holds the "À essayer" list, once per set of flavors (`getMixKey`). A mix keeps its shares, never its volumes, which `doseMixes` works out each time. Confirming a bottle with the same flavors takes it off, cancelling that bottle puts it back.
   - `rating-field.tsx` is the form for both; `kept-mix-card.tsx` and `mix-card.tsx` share `mix-item.tsx`. "Refaire" goes from one tab to the other through the `redo` handle of `calculator.tsx`.

Conventions:
- All percentages are entered as whole numbers (e.g. `50` for 50%) in the form and in model constructors; the models divide by 100 internally. Keep this when adding fields.
- All volumes are in mL and nicotine concentration in mg/mL.
- `src/components/ui/` is shadcn/ui (style `new-york`, lucide icons, Radix primitives). Add new shadcn components there rather than hand-writing equivalents. `src/components/ui/fieldset.tsx` is a project-specific wrapper that renders a Card on desktop and a Collapsible on mobile (via `src/hooks/use-media-query.tsx`).
- Theming: `next-themes` via `src/components/theme-provider.tsx` and `mode-toggle.tsx`; Tailwind v4 (`@tailwindcss/postcss`) with global styles in `src/app/globals.css`.
- Path alias `@/*` maps to `src/*`.