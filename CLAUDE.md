# mattematte.no

Norwegian web app for practising multiplication and division tables, aimed at
children (including those who struggle with math). SvelteKit 3 +
Svelte 5 runes + Tailwind 4 + vitest. Package manager is pnpm 12,
Node 26 (both pinned in `package.json`).

The app is built on research on fact fluency (Cover-Copy-Compare, Incremental
Rehearsal, explicit instruction with modelling, derived-fact strategies); the
design decisions are recorded in `V2_SPEC.md`. The first version (v1) was
removed in Nov 2026; its code is in git history before that.

## Conventions

- UI text is Norwegian (bokmål). Keep the warm, encouraging tone; never shame a
  wrong answer. Say "flervalg" and "svaralternativer", not "knapper".
- Svelte 5 runes (`$state`, `$derived`, `$props`, `$effect`). No legacy stores.
- Local constants in markup are declaration tags, `{const x = $derived(…)}`, not
  `{@const}`; conditional classes use a `class` array/object, not `class:`.
- Import alias `#lib/...` for `src/lib`.
- SvelteKit 3: adapter and preprocess are configured in
  `vite.config.ts` (there is no `svelte.config.js`); `tsconfig.json` extends
  `$app/tsconfig`; use `browser` from `$app/env` (not `$app/environment`) and
  `page` from `$app/state`. `#lib` is a package.json subpath import, so
  `.ts` modules must be imported with the extension (`#lib/facts.ts`).
  Param matchers live in `src/params/index.ts` via `defineParams` from
  `@sveltejs/kit/params`; `page.url.searchParams` is read-only, copy it with
  `new URLSearchParams(page.url.search)`.
- Svelte code is written through the `svelte-file-editor` agent and checked
  with `svelte-autofixer`.
- Logic modules must not touch `localStorage` directly; inject a storage
  adapter so they are testable. Logic lives in pure modules under `src/lib/`
  (`facts`, `mastery`, `scheduler`, `session`, `storage`, `strategies`, …)
  with no browser dependencies and an injected `rng`. Only
  `storage.browser.ts` and `app.svelte.ts` know about the browser.
- Tests with vitest next to the file (`*.test.ts`). Add tests for any change to
  scheduling, mastery, or answer generation.
- Respect `prefers-reduced-motion` for any new animation.
- Mobile first; everything must work at ~380px width.

## Routes

- `src/routes/(app)/` is the app (client-rendered, `ssr = false`): front page,
  `[op=op]` start screen and `[op=op]/okt` session, `fremgang`,
  `innstillinger`, `profil`. `[...legacy]` redirects old `/v2/…` and v1 URLs.
- `src/routes/(info)/` (`om`, `personvern`) is server-rendered.
- There is always an active profile (`ensureProfile`); nobody has to sign up.
- `src/lib/migrate-v1.ts` translates v1's localStorage once at startup; the
  v1 keys (`multiplicationTable`, `selected*Tables`, …) no longer exist after.

## Accessibility

- Math glyphs the child sees (`·`, `:`, `=`) are `aria-hidden` with an
  sr-only twin from `src/lib/spoken.ts` ("6 ganger 8").
- The session has one polite live region fed by `announcementFor`; do not add
  competing live regions.
- Never put `aria-hidden` around a link or button.
- Small text on white is at least `text-slate-500`. `.btn-primary` is
  emerald-600/700 for contrast.
- Every app route sets its own `<title>`; the info layout renders the default.
- After a phase change that removes the focused element, the session moves
  focus to the next thing to act on (only if focus fell back to `<body>`).

## Tooling

- Svelte MCP server (plugin `svelte`): run `svelte-autofixer` on every new or
  changed `.svelte` / `.svelte.ts` file until it reports nothing; use
  `get-documentation` before uncertain SvelteKit 3 decisions.
- `fallow` (static analysis) is a devDependency. `pnpm audit:code` gates only
  the files changed since `main`; findings are review points, not build
  failures.
- Pin bleeding-edge versions deliberately; upgrade between pieces of work,
  never in the middle of one. TypeScript stays on 6.x until svelte-check,
  typescript-eslint and @sveltejs/kit support 7.

## Workflow

- Before a larger change: propose a plan, wait for approval.
- Before committing: run `pnpm test`, `pnpm check`, `pnpm lint` and
  `pnpm audit:code`. Commit subjects follow Conventional Commits (`feat:`,
  `fix:`, `chore:`, `docs:`). No `Co-Authored-By` trailers.
- UX changes are left uncommitted until Brage has tested them, then folded
  into the appropriate unpushed commit. Never push unless asked.
- Subagents must never revert (`git checkout`/`git restore`) or reformat
  files they did not change; say so explicitly in every brief.
- Verify in headless Chrome (playwright-core + Chrome, axe-core) for anything
  visual or interactive; see the scratchpad driver scripts.
