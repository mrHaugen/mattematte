# mattematte.no

Norwegian web app for practising multiplication and division tables, aimed at
children (including those who struggle with math). SvelteKit 3 (preview) +
Svelte 5 runes + Tailwind 4 + vitest. Package manager is pnpm.

## Conventions

- UI text is Norwegian (bokmål). Keep the warm, encouraging tone; never shame a
  wrong answer.
- Svelte 5 runes (`$state`, `$derived`, `$props`, `$effect`). No legacy stores.
- Import alias `#lib/...` for `src/lib`.
- SvelteKit 3 preview: adapter and preprocess are configured in
  `vite.config.ts` (there is no `svelte.config.js`); `tsconfig.json` extends
  `$app/tsconfig`; use `browser` from `$app/env` (not `$app/environment`) and
  `page` from `$app/state`. `#lib` is a package.json subpath import, so
  `.ts` modules must be imported with the extension
  (`#lib/v2/facts.ts`). Param matchers live in `src/params/index.ts` via
  `defineParams` from `@sveltejs/kit/params`; `page.url.searchParams` is
  read-only, copy it with `new URLSearchParams(page.url.search)`.
- Svelte code under `src/lib/v2/components` and `src/routes/v2` is written
  through the `svelte-file-editor` agent and checked with `svelte-autofixer`.
- Logic modules must not touch `localStorage` directly; inject a storage
  adapter so they are testable. v1 logic lives in
  `src/lib/components/utils.ts`; v2 logic lives in pure modules under
  `src/lib/v2/` (`facts`, `mastery`, `scheduler`, `session`, `storage`, …)
  with no browser dependencies and an injected `rng`.
- Tests with vitest next to the file (`*.test.ts`). Add tests for any change to
  scheduling, mastery, or answer generation.
- Respect `prefers-reduced-motion` for any new animation.
- Mobile first; everything must work at ~380px width.

## Accessibility (v2)

- Math glyphs the child sees (`·`, `:`, `=`) are `aria-hidden` with an
  sr-only twin from `src/lib/v2/spoken.ts` ("6 ganger 8").
- The session has one polite live region fed by `announcementFor`; do not add
  competing live regions.
- Never put `aria-hidden` around a link or button. Use
  `src/lib/v2/components/BackButton.svelte`, not v1's.
- Small text on white is at least `text-slate-500`. `.btn-primary` contrast
  is fixed by an override scoped to `.v2-shell` in the v2 layout, because
  `src/app.css` is shared with v1.
- Every v2 route sets its own `<title>`; the root layout only renders the
  default title outside `/v2`.
- After a phase change that removes the focused element, the session moves
  focus to the next thing to act on (only if focus fell back to `<body>`).

## Tooling

- Svelte MCP server (plugin `svelte`): run `svelte-autofixer` on every new or
  changed `.svelte` / `.svelte.ts` file until it reports nothing; use
  `get-documentation` before uncertain SvelteKit 3 decisions.
- `fallow` (static analysis) is a devDependency. `pnpm audit:code` gates only
  the files changed since `main`; findings are review points, not build
  failures. Baseline on v1 (Sept 2026): 0 dead files/exports, 4 duplicated
  blocks between the route pages, `svelte-confetti` flagged as a devDependency
  used in production (accepted: SvelteKit bundles it).
- Pin bleeding-edge versions deliberately; upgrade between phases, never in
  the middle of one. TypeScript stays on 6.x until svelte-check,
  typescript-eslint and @sveltejs/kit support 7.

## Workflow

- v2 is built under the route `/v2` (`src/routes/v2/`, `src/lib/v2/`) on
  `main`. v1 routes, components and localStorage keys stay untouched until
  v2 is proven and migrated.
- All eight v2 phases are done (Sept 2026); next steps are listed at the end
  of `V2_SPEC.md`. Work follows `V2_SPEC.md` phase by phase. Before starting a phase: read the
  spec, propose a plan, wait for approval.
- After each phase: run `pnpm test`, `pnpm check`, `pnpm lint` and
  `pnpm audit:code`, then commit with a message prefixed `v2/phase-N:`.
- Subagents must never revert (`git checkout`/`git restore`) or reformat
  files they did not change; say so explicitly in every brief.
- Do not modify or migrate the v1 localStorage keys (`multiplicationTable`,
  `divisionTable`, `big-multiplicationTable`, `selected*Tables`).
