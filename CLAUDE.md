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
- Svelte 5 code: the main session writes it itself, looks things up with the
  Svelte MCP (`get-documentation`) when unsure, and runs `svelte-autofixer` on
  every Svelte file it changed before committing. The `svelte-file-editor` agent
  from the Svelte plugin is only for a large, bounded Svelte task, like other
  agents.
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

## Models

A queue job sets the model and effort of the main session in its first lines: `<!-- model: opus -->` and `<!-- effort: medium -->`. Without them the queue runs Opus at high. Whoever writes a job (Claude in a chat, a Claude Code session or a developer) chooses from this table. The aim is high quality without wasting tokens: choose by what the job is, not by how important the product is.

| The job                                                                                                                                                                                              | model  | effort                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| Small, well-described changes: text, docs, config and dependency lines, clean-up                                                                                                                     | sonnet | low for a line or two, medium otherwise                                 |
| Building from a finished description: screens, endpoints, fixes, upgrades, migrations from an approved design                                                                                        | opus   | medium when small and fully specified, high otherwise                   |
| Designing schema, RLS, grants, auth or security; work where the right answer is not obvious, such as an algorithm; debugging where the cause is not known; an independent review of code or security | fable  | medium; high only for an unusually deep job, such as a new access model |

Haiku is not used for code or for searching the code.

The session that runs the job:

- Does the job itself. A job is one chain where each step builds on the last; splitting it costs more than it saves.
- Never delegates the design of RLS, access, security or anything that touches money. It may hand an agent the implementation of a design that is already approved.
- Gives an agent only a bounded task: the exact files, the exact change and how to check it, and reads the agent's diff before anything is committed. A change of a handful of lines it makes itself. The agents are in `.claude/agents/` and run on Sonnet at high effort unless their file says otherwise; `Explore` (Sonnet) searches many files and sends back only the answer.
- Runs one agent at a time, in the foreground, and none while a heavy run is going.
- Stops a part that is harder than the job's model is meant for (a Sonnet job that meets RLS, say) and writes it as a `QUESTION FOR DEVELOPER:` line instead of going on. A rerun of that part on a stronger model costs less than running everything on it.
- Keeps the context small: reads large files in parts, and only the sections of documents the job needs.
- Ends the report with one line saying which model did which part.
