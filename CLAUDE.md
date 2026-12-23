# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is pnpm (see `pnpm-lock.yaml`). pnpm settings live in `pnpm-workspace.yaml`; pnpm no longer reads the `pnpm` field in `package.json`.

- `pnpm dev` - Next.js dev server (http://localhost:3000)
- `pnpm build` - production build, also typechecks but does not lint
- `pnpm start` - serve the production build
- `pnpm lint` - ESLint (flat config in `eslint.config.mjs`)

Deployed on Coolify through the `Dockerfile` (Node 26). Keep its pnpm version on the same major as local pnpm: pnpm 9 rejects `pnpm-workspace.yaml` without a `packages` field.

Held back on purpose: ESLint 9 (the React, import and jsx-a11y plugins do not accept 10) and TypeScript 6.0 (`typescript-eslint` requires <6.1).

- `pnpm test` - Vitest, once (`pnpm test:watch` to watch). Single file: `pnpm test src/models/Batch.test.ts`; single test: add `-t "name"`

Tests sit next to the code as `*.test.ts(x)`. They run in Node; component tests opt into jsdom with a `// @vitest-environment jsdom` first line. They do not check styling, so verify visual changes in the browser via `pnpm dev`.

`.forgejo/workflows/ci.yml` runs lint, tests and build on every PR. Renovate automerges minor and patch updates once it is green, so anything not covered there can reach `master` unreviewed.

## Architecture

A single-page Next.js 16 (App Router, React 19) app, UI in French. It is a calculator for mixing e-liquid ("liquide de cigarette electronique"): given a bottle size, target nicotine, base VG/PG ratio, and flavor dosages, it computes how much of each ingredient to add.

Data flow:

1. `src/app/page.tsx` renders `<Calculator />` (`src/components/calculator.tsx`), a client component.
2. `calculator.tsx` holds the form in react-hook-form, validated by a zod v4 schema (`zod/v4`, via `@hookform/resolvers`). Its `form.subscribe` callback runs on every value change and calls `Batch(values)`, storing the result in local state. There is a "Mode avance / Mode simple" toggle that shows the base and booster fieldsets and the per-flavor VG% input.
3. `src/models/` is the pure calculation layer, with no React imports:
   - `Batch.ts` is the entry point. `Batch(data)` builds a `BatchInstance`, which creates one `Boost`, one `Flavor` per flavor, and a `Base` sized to fill the remainder: `batch_volume - (flavors + boost)`. It returns a plain object (`volume`, `weight`, `base`, `boost`, `flavors`) that `BatchType` is derived from.
   - `Liquid.ts` holds the shared math: `volume` and `weight` getters with PG/VG splits, where PG is always whatever VG leaves. `Base`, `Boost` and `Flavor` extend it and only differ in how their volume is computed.
   - `constants.ts` holds the density factors `VG = 1.249` and `PG = 1.0361`, used to turn volumes into weights.
4. `src/components/bottle.tsx` is a purely presentational bottle visualization. It takes a `BatchType` and stacks colored segments (base, nicotine, flavors) by proportional height. It is rendered by `calculator.tsx` with the current result.

Conventions:
- All percentages are entered as whole numbers (e.g. `50` for 50%) in the form and in model constructors; the models divide by 100 internally. Keep this when adding fields.
- All volumes are in mL and nicotine concentration in mg/mL.
- `src/components/ui/` is shadcn/ui (style `new-york`, lucide icons, Radix primitives). Add new shadcn components there rather than hand-writing equivalents. `src/components/ui/fieldset.tsx` is a project-specific wrapper that renders a Card on desktop and a Collapsible on mobile (via `src/hooks/use-media-query.tsx`).
- Theming: `next-themes` via `src/components/theme-provider.tsx` and `mode-toggle.tsx`; Tailwind v4 (`@tailwindcss/postcss`) with global styles in `src/app/globals.css`.
- Path alias `@/*` maps to `src/*`.

## Gotchas

- `bottle.tsx` builds `h-${...}` with a computed number; Tailwind cannot see dynamically built class names, so that height is not generated.
- `calculator.tsx` logs every computed batch with `console.log`.
