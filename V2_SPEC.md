# mattematte.no v2 — spesifikasjon

Dette dokumentet er kilden for v2-arbeidet (se CLAUDE.md). Det erstatter det
opprinnelige engelske utkastet og gjenspeiler beslutningene tatt 10. september
2026 og planen som ble godkjent samme dag. Faser markeres ✅ når de er
committet på `main`.

**November 2026: v2 er appen.** Rutene ble flyttet fra `/v2` til roten, v1
ble fjernet og `src/lib/v2` ble `src/lib`. Stier under refererer til slik det
var under utviklingen; se «Migrering» nederst.

Avvik fra det opprinnelige utkastet:

- v2 bygges under ruten `/v2` på `main`, ikke på en egen gren.
- Automatisk læringssti er hovedinngang; tabellvalg er sekundært.
- Svarmåte følger mestring (svaralternativer til faktaet er svart riktig to
  ganger på rad uten hint, deretter numpad); numpad er ikke en valgfri fase 6.
- Nye fakta introduseres eksplisitt (vis → dekk til → skriv inn) før drill.
- Deling deler kanonisk record med gangefaktaet («faktatrekant»), men har egen
  sti og egen fremgang.
- Lokale profiler og øktform «uten klokke» er lagt til.

## Kontekst

mattematte.no er en SvelteKit-app for å øve gange- og deletabellene. En gjennomgang mot forskningen på faktaflyt (Evaluation_of_mattematte.md, The_Best_Evidence-Based_Ways_to_Teach_Multiplication_Facts.md) viser at dagens versjon mangler det som betyr mest for elever som strever: scheduleren er i praksis tilfeldig (thinkTime i ms dominerer, `correct` har feil fortegn), tre svarknapper er gjenkjenning og ikke gjenhenting, feil svar modelleres aldri, det finnes ingen høy-suksess-miks (Incremental Rehearsal), ingen strategi-/begrepslag for 1–10, kommutativitet ignoreres og fremgang vises aldri.

v2 bygges under ruten `/v2` på `main`, helt adskilt fra v1 (ruter, komponenter og localStorage-nøkler i v1 røres ikke). Blir det vellykket, migreres v1 senere.

### Beslutninger tatt med Brage (bindende)

| Tema      | Valg                                                                                                                                                                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Omfang    | Alt: gange 1–10, dele, og den store tabellen 11–19                                                                                                                                                                                                 |
| Inngang   | Automatisk læringssti («Øv») som hovedvalg; «Velg selv» (tabellvalg) sekundært                                                                                                                                                                     |
| Svarmåte  | Automatisk etter mestring: 3 svaralternativer til de to siste scorede svarene er riktige (`NEARLY_KNOWN_STREAK`), deretter numpad; ett feil svar gir alternativene tilbake. Overstyring i innstillinger (auto / alltid flervalg / alltid tastatur) |
| Nye fakta | Eksplisitt introduksjon (vis ferdig utregnet + strategi + prikkebilde → dekk til → barnet skriver inn) før drill                                                                                                                                   |
| Feil svar | Modellering: vis hele faktaet, barnet skriver det inn (teller ikke som bevis), faktaet kommer igjen 2–4 oppgaver senere                                                                                                                            |
| Øktform   | Tid (som i dag, standard) + «uten klokke» med fast antall (10/20)                                                                                                                                                                                  |
| Profiler  | Enkle lokale profiler (navn + emoji) i localStorage, ingen kontoer. Ingen oppsett: første besøk får en navnløs spiller, navn kan gis senere                                                                                                        |
| Deling    | Egen sti og egen fremgang, samme familierekkefølge, hint peker mot gangefaktaet                                                                                                                                                                    |
| Gren      | Direkte på `main`, commits prefikset `v2/phase-N:`                                                                                                                                                                                                 |
| Ikke-mål  | Kontoer/sync/server, lyd, endre visuelt design                                                                                                                                                                                                     |

---

## Grunnregler for alle faser

- v2-kode ligger i `src/lib/v2/` (rene moduler + `components/`) og `src/routes/v2/`. Ingenting i `src/lib/components/` eller `src/routes/(app)|(info)` endres.
- Rene moduler har ingen `localStorage`, `window`, `$app/*` eller `Math.random`. Alt som trenger tilfeldighet tar `rng: () => number`. Kun `storage.browser.ts` og `.svelte`-filer rører nettleseren.
- Hver fase avsluttes med `pnpm test`, `pnpm check`, `pnpm lint`, `pnpm audit:code` (fallow, fra fase 0) og commit `v2/phase-N: …`. Neste fase starter ikke før forrige er gjennomgått.
- Gjenbruk uendret fra `#lib/components/`: `AnswerButton.svelte`, `Modal.svelte`, `BackLink.svelte`, `BackButton.svelte`, `ConfettiOnClick.svelte`, og de rene funksjonene `generateGuidedSteps` / `bigMultiplicationHintLines` fra [utils.ts](src/lib/components/utils.ts). `Challenge.svelte` gjenbrukes ikke; v2 får egen `Session.svelte`.
- Operasjons-id-er gjenbruker v1-slugs: `'multiplication' | 'division' | 'big-multiplication'`.
- Bruk `$app/env` (som v1) og `$app/state`, ikke `$app/environment`.

---

## Modul-layout `src/lib/v2/`

| Fil                  | Ansvar                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `rng.ts`             | `Rng`, `seededRng` (mulberry32), `pickWeighted`, `shuffle`, `randInt`                                                               |
| `facts.ts`           | Faktaunivers, kanoniske id-er (`m:3x7`, `d:3x7`, `b:13x17`, alltid a ≤ b), familierekkefølge, visningsorientering, tabellfiltrering |
| `mastery.ts`         | `FactRecord`, terskler, `applyAttempt`, `markIntroduced`                                                                            |
| `alternatives.ts`    | 3-knappers distraktorer per operasjon (fikser v1-feilen der `3×1` gir 0 og −3)                                                      |
| `strategies.ts`      | Norske hint-regler, ferdig utregnede linjer, prikkebilde-spec, delehint, stor-tabell-hintlinjer                                     |
| `scheduler.ts`       | `pickNext`: bøtter, miks, svakhetsvekt, ikke-gjenta-vindu, re-kø, drypp av nye fakta                                                |
| `session.ts`         | Ren reducer: intro → drill → feedback / error-model → error-copy → summary; valg av svarmåte; statistikk                            |
| `session-url.ts`     | `parseSessionParams` / `sessionUrl` (search params ↔ `SessionConfig`)                                                               |
| `storage.ts`         | `StorageAdapter`-grensesnitt, `memoryStorage`, nøkkelskjema, versjonert (de)serialisering, `purgeOtherVersions`                     |
| `storage.browser.ts` | `localStorageAdapter()` (eneste fil som rører `localStorage`)                                                                       |
| `profiles.ts`        | Profil-CRUD over en `StorageAdapter`, emoji-liste                                                                                   |
| `settings.ts`        | Per-profil `Settings` med defaults                                                                                                  |
| `progress.ts`        | `gridFor`, `familyProgress`, `recommendedNextTable`                                                                                 |
| `messages.ts`        | Kopi av tekstlistene fra Challenge.svelte + `randomMessage(list, rng)`                                                              |
| `app.svelte.ts`      | Rune-modul: `activeProfile`, `settings`, `storage` for /v2-UI                                                                       |

### Nøkkeldatastrukturer

```ts
// facts.ts
type Operation = 'multiplication' | 'division' | 'big-multiplication';
type FactId = string; // 'm:3x7' — a <= b
interface Fact {
	id: FactId;
	op: Operation;
	a: number;
	b: number;
	product: number;
}
interface FactDisplay {
	left: number;
	right: number;
	symbol: '×' | ':';
	answer: number;
	text: string;
}
const FAMILY_ORDER = {
	small: [2, 10, 5, 1, 'squares', 3, 4, 6, 9, 7, 8],
	big: [11, 12, 15, 13, 14, 16, 17, 18, 19]
};
allFacts(op); // gange/dele: 55 kanoniske fakta 1..10; stor: 45 fakta 11..19
tableFacts(op, [n]); // a ∈ tables || b ∈ tables  (tabell 10 er valgbar)
pathOrder(op); // familie for familie, medfaktor stigende, hvert fakta én gang
displayFor(fact, rng); // tilfeldig a×b / b×a; deling: product : x = y i tilfeldig orientering

// mastery.ts
type Status = 'new' | 'introducing' | 'learning' | 'known';
type AttemptKind = 'scored' | 'hinted' | 'copy';
interface FactRecord {
	id: FactId;
	status: Status;
	recent: { ok: boolean; ms: number; typed: boolean; at: number }[]; // siste 5 scorede forsøk
	avgThinkMs: number | null; // EMA over scorede riktige
	attempts: number;
	errors: number;
	hints: number;
	lastAskedIndex: number;
	introducedAt: number | null;
	updatedAt: number;
}
const MASTERY = {
	RECENT_WINDOW: 5,
	KNOWN_STREAK: 3,
	KNOWN_MAX_THINK_MS: 3000,
	NEARLY_KNOWN_STREAK: 2,
	EMA_ALPHA: 0.4,
	DEFAULT_THINK_MS: 3500
};
```

Regler i `applyAttempt`:

- `copy` (innskriving etter feil eller etter intro): oppdaterer bare `lastAskedIndex`/`updatedAt`. Aldri bevis.
- `hinted` + riktig: `attempts++`, ikke pushet til `recent`, ingen EMA, ingen forfremmelse.
- `hinted`/`scored` + feil: push `{ok:false}`, `errors++`, `known → learning`.
- `scored` + riktig: push `{ok:true}`, EMA-oppdatering, `introducing → learning`, deretter `learning → known` hvis siste 3 er riktige og `avgThinkMs < 3000`.
- Aldri degradering under `learning`.
- Tenketid for numpad måles fra oppgaven vises til **første siffertast** (gjenhentingslatens, ikke skrivehastighet). Én terskel for begge svarmåter. `typed` lagres for fremgangsdetaljer og senere tuning.

Deling deler kanonisk par-record («faktatrekant»): `d:3x7` vises som `21 : 7` eller `21 : 3`. Dette avviker fra V2_SPEC 3.4 og skal nevnes i commit-meldingen for fase 1.

### Scheduler (`scheduler.ts`)

```ts
const SCHEDULER = {
  MAX_INTRODUCING: 2, MIN_DRILL_POOL: 3, INTRO_GAP: 5,
  NO_REPEAT_WINDOW: 3, MIN_POOL_FOR_WINDOW: 4,
  REQUEUE_MIN: 2, REQUEUE_MAX: 4,
  SHARE: { introducing: 0.35, learning: 0.40, known: 0.25 }, // renormaliseres over ikke-tomme bøtter; tunbar
  GAP_BONUS_CAP: 20
};
interface SchedulerContext { records; pool: FactId[]; order: FactId[]; history: FactId[];
  requeue: { id; dueIndex }[]; itemIndex; lastKind: 'intro'|'drill'|null; drillsSinceIntro; rng }
pickNext(ctx): { id: FactId; kind: 'intro' | 'drill' } | null
```

Algoritme, i rekkefølge:

1. **Re-kø først.** Finnes `requeue` med `dueIndex <= itemIndex`, returner den tidligste som `drill` (overstyrer ikke-gjenta-vinduet).
2. **Bøtter** fra `pool`: `introducing`, `learning`, `known`; `next` = `order`-oppføringer med status `new`.
3. **Introdusere?** Alle sanne → `{ id: next[0], kind: 'intro' }`: det finnes `new` fakta, `introducing.length < 2`, `lastKind !== 'intro'`, og (`drillPool.length < 3` **eller** `drillsSinceIntro >= 5`). Helt fersk elev: intro A, drill A, intro B, drill A/B… låst på 2 til én blir `learning`.
4. **Drillbøtte** etter `SHARE`, deretter vektet trekk innen bøtten: `w = (1 + 3·recentErrors + avgThinkSec) · (1 + min(gap, 20)/10)` der `gap = itemIndex − lastAskedIndex` (aldri spurt → cap). Gap-faktoren gir spredning.
5. **Ikke gjenta** id-er blant siste 3 i `history` når `pool.length >= 4`; tømmes bøtten, fall til neste; tømmes alle, ignorer vinduet.

«Velg selv»: `pool = tableFacts(op, tables)`, `order = pathOrder(op).filter(in pool)`; ellers identisk, så en elev som velger bare 7-gangen får fortsatt 2-om-gangen-drypp. Stor tabell: samme scheduler, `kind: 'intro'` rendres av den veiledede veiviseren.

### Session-reducer (`session.ts`)

```ts
type InputMode = 'buttons' | 'numpad';  type AnswerMode = 'auto' | InputMode;
type Limit = { kind: 'time'; seconds } | { kind: 'count'; items };
interface SessionConfig { op; mode: { kind: 'path' } | { kind: 'tables'; tables: number[] }; limit; answerMode }
type Phase = 'intro-show' | 'intro-copy' | 'drill' | 'feedback' | 'error-model' | 'error-copy' | 'summary';
type SessionEvent = { type: 'start'; at } | { type: 'answer'; value; thinkMs; at } | { type: 'hint' }
                  | { type: 'ready' } | { type: 'continue'; at } | { type: 'timeUp'; at };
reduce(state, event, deps): SessionState   // ren, returnerer ny state
decideInput(status, answerMode): InputMode // auto: new/introducing → buttons, ellers numpad
```

Overganger:

- `start` → `nextItem()` → `intro-show` eller `drill`.
- `intro-show` (viser «6 × 8 = 48», strategilinje, prikkebilde) + `ready` («Jeg er klar») → `intro-copy` (svaret dekkes til, barnet skriver inn). Riktig → `markIntroduced`, neste. Feil → tilbake til `intro-show` uten record-endring. Dette er Cover-Copy-Compare.
- `drill` + `hint` → `hintLevel++`, `record.hints++`.
- `drill` + `answer` riktig → `applyAttempt(hintLevel ? 'hinted' : 'scored', ok)` → `feedback`.
- `drill` + `answer` feil → `applyAttempt(…, !ok)`, push `requeue { dueIndex: index + randInt(2,4) }` → `error-model` («Nesten! 7 × 8 = 56» + ferdig linje, riktig knapp markert, ~1,5 s, respekterer reduced motion).
- `error-model` + `continue` → `error-copy` (knapper omstokket / numpad tømt). Riktig → `applyAttempt('copy')` → `feedback`. Feil → `error-model` igjen, ingen ekstra feil registrert.
- `feedback` + `continue` → `summary` hvis count-grense nådd, ellers neste.
- `timeUp` → `summary`.
- Stats: `itemsDone`, `correctFirstTry`, `errors`, `hintsUsed`, `newLearned` (→ learning i denne økten), `becameKnown`.

Persistens ligger ikke i reduceren: `Session.svelte` lagrer `{records, itemCounter}` etter hver dispatch.

### Lagring og profiler

```
mm:v2:<SCHEMA_VERSION>:profiles
mm:v2:<v>:<profileId>:settings
mm:v2:<v>:<profileId>:<op>          → { v, records, itemCounter }
```

Alle blobs bærer `v`. Inkompatibel endring → bump `SCHEMA_VERSION`; loaders returnerer defaults ved manglende nøkkel, parse-feil eller versjonsavvik; `purgeOtherVersions` kjøres ved layout-mount og sletter `mm:v2:`-nøkler med annen versjon. Ingen migrering, ingen tilgang til v1-nøkler.

`Settings = { v, answerMode: 'auto', defaultLimit: { kind: 'time', seconds: 120 }, lastTables? }`.

---

## Rutetre `src/routes/v2/`

```
src/params/v2op.ts                        matcher: OPERATIONS.includes(param)
src/routes/v2/+layout.ts                  export const ssr = false; prerender = false
src/routes/v2/+layout.svelte              kopi av (app)-shellet + init storage/profil (ensureProfile: det finnes
                                          alltid en aktiv spiller), purgeOtherVersions(), profil-chip → /v2/profil
src/routes/v2/+page.svelte                forside: tre operasjonskort, lenker «Fremgang», «Innstillinger»
src/routes/v2/profil/+page.svelte         «Hva heter du?» — navn + figur for aktiv spiller, bytt, legg til, slett
src/routes/v2/[op=v2op]/+page.svelte      startskjerm: «Øv» | «Velg selv» (tabellgrid), øktform tid | uten klokke, «Start»
src/routes/v2/[op=v2op]/okt/+page.svelte  økt: leser search params, rendrer <Session>
src/routes/v2/fremgang/+page.svelte       fremgangsgrid, faner per operasjon, detalj, nullstill per operasjon
src/routes/v2/innstillinger/+page.svelte  svarmåte, lenke til profil
```

URL-skjema: `/v2/multiplication/okt?mode=path&limit=time&n=2` og `/v2/multiplication/okt?mode=tables&t=3,7,10&limit=count&n=20`. Trygge defaults (`mode=path`, `limit=time`, `n=2`).

`ssr = false` for hele /v2 fordi alt avhenger av profil/localStorage. Verifiser i fase 2 at SvelteKit 3-preview respekterer opsjonen (view-source av `/v2` skal være et tomt skall). Fallback: `browser`-guards + `onMount`.

---

## Nye komponenter `src/lib/v2/components/`

- `Session.svelte` — eier reducer-state, nedtelling, 550/1500 ms `continue`-timere, persistens, rendrer etter `phase`. `{#key sessionRun}` for «En gang til» uten navigasjon. Rydder timere i `$effect`-cleanup.
- `FactPrompt.svelte` — stor `6 · 8`-linje; i numpad-modus vises `= 4_`.
- `AnswerChoices.svelte` — tre `AnswerButton`, `highlight` for riktig knapp i `error-model`.
- `Numpad.svelte` — `grid-cols-3`, taster 1–9, `⌫`, 0, «Svar» (`btn-primary`, disabled når tom). 64 px høye taster. Ingen `<input>` (unngår native tastatur). `<svelte:window onkeydown>` for 0–9/Backspace/Enter/Escape. `onfirstkey` for tenketid. Maks 3 siffer. `sr-only aria-live="polite"` speiler verdien.
- `IntroCard.svelte` — ferdig fakta + strategilinje + `DotArray`, «Jeg er klar»-knapp, deretter tildekket svar og innskriving.
- `DotArray.svelte` — SVG-prikker fra `{rows, cols, splitAfterRow?, ghostRows?}`, `max-w-[240px]`, `aria-label`.
- `HintPanel.svelte` — «💡 Vis hint» → strategilinje → «Vis bilde» → `DotArray`; stor tabell: hint-stige.
- `ErrorModel.svelte` — «Nesten! 7 × 8 = 56» + ferdig linje.
- `SessionHud.svelte` — BackLink + nedtelling eller `n/N` + ✓-teller (port av fixed/roomy-blokken).
- `Summary.svelte` — v1-layout + «N nye fakta lært» + «N fakta nesten sikre»; per-minutt-flis kun ved tidsgrense.
- `BigIntro.svelte` — kopi av `GuidedSteps.svelte` som tar `Fact`, viser riktig steg-verdi 1,5 s ved bom og går videre.
- `ProgressGrid.svelte`, `FactDetail.svelte`, `ProfilePicker.svelte`, `TablePicker.svelte`, `LimitPicker.svelte`.

Fast høyde på svarområdet (`min-h-[280px]`) så prompten ikke hopper når svarmåte byttes per oppgave.

---

## Faser

### Fase 0 — `chore: upgrade to latest SvelteKit 3 preview, Svelte 5 and Vite 8` ✅ ferdig (d2a6288)

Mål: stå på nyeste verktøykjede før v2-arbeidet starter, så ingen fase senere blandes med rammeverksoppgradering.

Faktagrunnlag (sjekket 10. september 2026): SvelteKit 4 finnes ikke. Nyeste stabile SvelteKit er 2.70.3; SvelteKit 3 er forhåndsversjon (3.0.0-next.27, 8. sept). Prosjektet er allerede på 3.0.0-next.10 med konfig i vite.config.ts og `$app/env`, så veien videre er å følge preview-sporet, ikke gå ned til 2.x. Svelte 5.57.0 er nyeste stabile Svelte; Svelte 6 finnes ikke.

Oppgraderinger (alle devDependencies):

| Pakke                                                                                     | Fra           | Til                                       |
| ----------------------------------------------------------------------------------------- | ------------- | ----------------------------------------- |
| `@sveltejs/kit`                                                                           | 3.0.0-next.10 | 3.0.0-next.27 (`next`-tag)                |
| `@sveltejs/adapter-vercel`                                                                | 7.0.0-next.2  | 7.0.0-next.9 (`next`-tag, må følge kit)   |
| `svelte`                                                                                  | 5.56.6        | 5.57.0                                    |
| `@sveltejs/vite-plugin-svelte`                                                            | 7.2.0         | 7.3.0                                     |
| `vite`                                                                                    | 8.1.5         | 8.3.0                                     |
| øvrige (`vitest`, `svelte-check`, `eslint-plugin-svelte`, `tailwindcss`, `typescript`, …) |               | nyeste patch/minor via `pnpm up --latest` |

Kjente bruddendringer next.11 → next.27 er i adapter-/server-API (`Server`-konstruktør og `SSRManifest` fjernet fra offentlige typer, `builder.generateManifest` erstattet, feil kastes når server ikke respekterer single-flight-mutasjoner, env populeres før `instrumentation.server.js`). Ingen av delene brukes i app-koden. adapter-vercel next.9 er laget mot kit next.27.

Steg:

1. `pnpm up @sveltejs/kit@next @sveltejs/adapter-vercel@next svelte@latest @sveltejs/vite-plugin-svelte@latest vite@latest`, deretter `pnpm up --latest` for resten.
2. `pnpm install`, `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`. Rett eventuelle typefeil eller deprekeringer (særlig i [Challenge.svelte](src/lib/components/Challenge.svelte) og de to `time/[length]`-sidene som bruker `$app/env` og `$app/state`).
3. `pnpm dev`: gå gjennom `/`, `/multiplication/time/1`, `/division/time/1`, `/big-multiplication/lett/time/1`, `/om`. Bekreft at v1 oppfører seg likt.
4. `pnpm build && pnpm preview` for å verifisere Vercel-adapteren bygger.
5. Legg til `"engines": { "node": ">=22" }` i package.json (`.npmrc` har `engine-strict=true` uten `engines`-felt; lokal Node er 24.4.1).
6. **Fallow (statisk kodeanalyse)**: `pnpm add -D fallow` (3.24.1). Verktøyet finner ubrukt kode/eksporter/avhengigheter, sirkulære imports, duplisering, kompleksitet og Tailwind-drift, og har innebygd SvelteKit-plugin. Prosjektet har allerede en gitignorert `.fallow/`-cache fra en tidligere `npx`-kjøring.
   - Kjør `pnpm exec fallow recommend` og deretter `pnpm exec fallow init` for å få en `.fallowrc.json` tilpasset stacken. Legg til `ignorePatterns` for `.svelte-kit/`, `.vercel/` og `build/` om de ikke plukkes opp automatisk.
   - Kjør `pnpm exec fallow --format json --quiet` én gang på v1 og noter baseline (antall funn). Rett bare åpenbare ting i v1 (ubrukte eksporter), ikke refaktorer.
   - Legg til script `"audit:code": "fallow audit"` i package.json. Etter hver v2-fase kjøres `pnpm audit:code` i tillegg til test/check/lint; det gater bare filene fasen endret. Funn behandles som review-punkter, ikke som byggfeil (exit 1 = funn, 2 = feil).
   - Valgfritt: `pnpm exec fallow agent install --dry-run` for å se hva MCP-registrering, skill og commit-gate for Claude Code ville lagt til. Kjøres uten `--dry-run` bare hvis Brage vil ha MCP-integrasjonen; den blir aktiv etter omstart av sesjonen.
7. Commit. Deploy til Vercel og sjekk mattematte.no før fase 1 starter.

Hvis next.27 viser seg ustabil i praksis (byggfeil i adapteren, regresjon i v1), er fallback å pinne på nyeste next som bygger rent, og notere det i CLAUDE.md.

### Fase 1 — `v2/phase-1: pure core` ✅ ferdig

Mål: all bevis-kritisk logikk finnes og er testet, uten UI. Appen er uendret for brukere.

Opprett: `src/lib/v2/{rng,facts,mastery,alternatives,scheduler,storage,storage.browser,profiles,settings,messages}.ts` med `.test.ts`. Endre: `CLAUDE.md` (rutebasert /v2 på main, modulkart, `$app/env`), `V2_SPEC.md` (erstattes med beslutningene og fasene i denne planen, siden CLAUDE.md peker dit).

Tester:

- `facts`: 55 unike kanoniske id-er; `factId(7,3) === factId(3,7)`; `tableFacts([3])` inneholder `m:3x7` og `m:1x3`; `tableFacts([10])` har 10; `pathOrder` starter med 2-familien, inneholder alle én gang, kvadratene 3,4,6,7,8,9 kommer før 3-familien; stor sti har 45 og starter med 11; `displayFor` deling er konsistent og begge orienteringer forekommer.
- `mastery`: forfremmelse etter 3 raske riktige; ikke ved avg ≥ 3000; degradering ved feil; `introducing → learning`; hinted riktig forfremmer aldri; hinted feil teller som feil; copy endrer bare `lastAskedIndex`; EMA; `recent` cappes på 5; `isNearlyKnown`.
- `alternatives`: alltid 3 unike, inneholder svaret, alle ≥ 1 for alle fakta inkl. `1×1`, `3×1`; stor: samme siste siffer.
- `scheduler` (seeded rng): fakta med feil trekkes langt oftere enn kjent (1000 trekk); siste 3 gjentas aldri ved pool ≥ 4; vindu ignoreres ved pool = 2; re-kø serveres på `dueIndex` selv inne i vinduet; fersk elev: maks 2 `introducing`, aldri to intro på rad; med ≥ 3 drillbare fakta er intro ≥ 5 drills fra hverandre; nye følger `order`; manuell pool velger aldri utenfor tabellene; `weightOf` monoton i feil og tenketid; gap-bonus.
- `storage`: fersk state ved manglende nøkkel og versjonsavvik; roundtrip; `purgeOtherVersions` sletter bare `mm:v2:<annen>`; `resetOperation`; skriver aldri uprefiksede nøkler.
- `profiles`: opprett/aktiver/slett; aktiv nullstilles ved sletting.

### Fase 2 — `v2/phase-2: walking skeleton` ✅ ferdig

Mål: `/v2` brukbar ende-til-ende for gange og dele: profil → Øv → tidsøkt med 3 knapper, minimal intro (vis → dekk til → skriv inn), feilretting med modellering + copy + re-kø, oppsummering.

Opprett: `session.ts` + test, `session-url.ts` + test, `app.svelte.ts`, `src/params/v2op.ts`, rutene `v2/+layout.ts`, `+layout.svelte`, `+page.svelte`, `profil/`, `[op=v2op]/` (kun Øv + tidsvalg), `[op=v2op]/okt/`; komponentene `Session`, `FactPrompt`, `AnswerChoices`, `IntroCard` (uten strategi/prikker ennå), `ErrorModel`, `SessionHud`, `Summary`, `ProfilePicker`, `LimitPicker`.

Tester (`session.test.ts`): start gir intro for fersk elev; riktig intro-copy markerer introducing; feil intro-copy endrer ikke records; drill riktig → feedback → neste; drill feil → error-model → error-copy med omstokkede knapper → feedback, record har én `false`, faktaet serveres igjen ved +2..+4; copy feil → error-model uten ekstra feil; `timeUp` → summary; count-grense → summary etter N; `newLearned`/`becameKnown`; `decideInput`-matrise; `parseSessionParams` defaults og roundtrip.

Manuelt: `/v2` → profil → Multiplikasjon → Øv 1 min → intro for 2-familien → gjør en feil, se modellkort, copy og re-spørsmål 2–4 senere → oppsummering → «En gang til» → refresh og bekreft persistens → `/v2/division` → v1 `/multiplication` virker fortsatt og v1-nøkler er urørt (DevTools → Application). Bekreft `ssr = false` via view-source.

### Fase 3 — `v2/phase-3: strategies, worked intro, hints` ✅ ferdig

Mål: begrepslaget. Full `IntroCard` (ferdig linje + `DotArray`), `HintPanel` i drill (hintede forsøk ekskludert fra bevis), delehint mot gangefaktaet, feilmodell viser ferdig linje.

Opprett: `strategies.ts` + test, `DotArray.svelte`, `HintPanel.svelte`. Regelrekkefølge (første treff vinner, sjekket mot begge faktorer): ×1, ×2, ×10, ×5, kvadrat, ×9, ×3, ×4, ×6, ×7, ×8. Prikkebilde: ×6 → 5 rader + 1 uthevet; ×9 → 10 rader med siste rad ghostet; ×4 → splitt etter rad 2.

Tester: regelpresedens for alle fakta 1–10; `hint` inneholder aldri produktet som talltoken; `worked` slutter med produktet; array-dimensjoner = faktaet; delehint inneholder `× ? =` og divisor; hinted riktig etterlater `recent` uendret.

Manuelt: intro viser linje + prikker; hint-stige tekst → bilde; 380 px: 10×10-prikker passer.

### Fase 4 — `v2/phase-4: numpad and answer-mode setting` ✅ ferdig

Mål: gjenhentingsøving. `Numpad.svelte`, `decideInput` per oppgave, tenketid fra første tast, `/v2/innstillinger` med svarmåte, `settings.ts` koblet til `SessionConfig`.

Tester: auto: `new` → knapper, `learning` → numpad; overstyring respekteres; typed svar lagrer `typed: true` og oppgitt `thinkMs`; error-copy i numpad tømmer verdi; `settings` defaults/roundtrip.

Manuelt: fysisk tastatur på desktop; iOS Safari åpner ikke native tastatur; svarområdet hopper ikke; `aria-live` leser verdi; reduced motion.

### Fase 5 — `v2/phase-5: velg selv and uten klokke` ✅ ferdig

Mål: manuelt tabellvalg (1–10 inkl. 10; 11–19 for stor) og antallsøkter på startskjermen; siste valg huskes per profil.

Opprett: `TablePicker.svelte`; endre `[op]/+page.svelte`, `LimitPicker`, `SessionHud` (`7/20` i stedet for klokke), `Summary` (ingen per-minutt i count), `session-url.ts`.

Tester: `mode=tables&t=3,7,10` inkl. søppel (`t=abc,99` droppes, tom → path); tabell-pool serverer aldri utenfor valget; count-økt slutter nøyaktig ved N (intro + copy teller som én).

Manuelt: velg bare 7 som fersk profil → bare 2 nye fakta drypper; 10 oppgaver → oppsummering etter 10; startskjerm husker valg.

### Fase 6 — `v2/phase-6: fremgang and richer summary` ✅ ferdig

Mål: `/v2/fremgang` grid (grå new / gul learning / grønn known), celledetalj, nullstill per operasjon med bekreftelse, faner, «Anbefalt neste»-chip i `TablePicker` (første familie i `FAMILY_ORDER` med `new` fakta), oppsummeringstekster «nye fakta lært» / «nesten sikre».

Opprett: `progress.ts` + test, `ProgressGrid.svelte`, `FactDetail.svelte`, `fremgang/+page.svelte`.

Tester: celle (3,7) og (7,3) deler status; statusteller summerer til 55; anbefalt neste = 2 for fersk, 10 når 2-familien er learning/known, hopper over fullt kjente; stor grid er 9×9.

Manuelt: grid ved 380 px (celler ≥ 30 px); detalj viser «Snitt 2,4 s» og siste resultater ✓/✗; nullstill spør «Er du sikker?» og tømmer bare den operasjonen.

### Fase 7 — `v2/phase-7: den store tabellen` ✅ ferdig

Mål: 11–19 på samme pipeline: sti 11, 12, 15, 13, …; `BigIntro` som intro-steg; stor-tabell-distraktorer; hint-stige i drill; fremgangsfane; Velg selv 11–19.

Opprett: `BigIntro.svelte`; endre `Session` (intro-renderer etter op), `HintPanel`, `strategies.ts` (`bigHintLines`), `ProgressGrid`, `TablePicker`.

Tester: stor intro fullført markerer introducing; stor drill-feil modellerer med hintlinjer tilgjengelig.

Manuelt: bom på veiviser-steg viser riktig verdi og går videre; hint-stige 1–4; numpad tar 3 siffer (361).

### Fase 8 — `v2/phase-8: polish, a11y, docs` ✅ ferdig

Mål: `aria-live`-regioner (én polite for feedback + tastet verdi; ikke assertive på hele prompten), fokus etter fasebytte, reduced-motion-gjennomgang, 380 px på alle ruter, norsk tekstgjennomgang (aldri «feil»), fotnote «Alt lagres bare på denne enheten», README/CLAUDE.md endelig. Eventuell lenke fra v1 `/om` til `/v2` kun hvis Brage vil.

---

## Teststrategi

- Kun logikk-vitest for `src/lib/v2/*.ts` med seeded rng og eksplisitte `at`-tidsstempler. Det er der den forskningsbaserte atferden bor.
- Ingen komponent-testrunner nå: SvelteKit 3-preview + Svelte 5.56 + Vite 8 + Vitest 4 gjør `vitest-browser-svelte`/jsdom til en verktøyrisiko med liten gevinst mens `Session.svelte` er et tynt skall over en ren reducer. Manuell sjekkliste per fase er komponenttesten. Revurder etter fase 8.
- `src/lib/components/utils.test.ts` (v1) røres ikke.

## Verifisering ende-til-ende

1. `pnpm test && pnpm check && pnpm lint` grønt etter hver fase, og `pnpm audit:code` uten nye funn fasen ikke kan forklare.
2. `pnpm dev`, åpne `http://localhost:5173/v2` i mobil-viewport (iPhone SE, 375×667) og desktop.
3. Gå gjennom manuell sjekkliste for fasen.
4. Bekreft at `/`, `/multiplication`, `/division`, `/big-multiplication` i v1 er uendret og at v1-nøklene (`multiplicationTable`, `selectedMultiplicationTables` …) er urørt.
5. Deploy skjer via Vercel git-integrasjon; `/v2` kan testes live på mattematte.no/v2 etter hver fase.

## Risikoer

- `export const ssr = false` i `+layout.ts` på SvelteKit 3-preview: verifiser i fase 2.
- SvelteKit 3 er forhåndsversjon; nye next-utgivelser kan bryte ting underveis. Pinn versjoner eksakt (uten `^`) etter fase 0 og oppgrader bevisst mellom faser, ikke midt i en.
- `page.params.op` er typet `string | undefined` i preview; matcher garanterer verdien, kode bruker `?? 'multiplication'`.
- `/v2/time/5` faller til v1s catch-all med `arithmeticOperation='v2'`; harmløst, ikke lenket.
- Plausible ligger i rot-layout og røres ikke; ingen egne events.
- «En gang til» på samme URL remounter ikke; bruk `{#key}`.
- Timere må ryddes ved navigasjon for å unngå dispatch inn i summary-state.
- Delingsmodellen (faktatrekant) avviker fra V2_SPEC 3.4; synliggjøres i fase 1-commit.

## Neste steg etter fase 8

Alle åtte faser er ferdige. v2 er klar for utprøving på mattematte.no/v2.

1. **Prøv med barn**, gjerne også noen som strever med matte. Se etter om
   introduksjonen, feilmodelleringen og hintene blir forstått, og om økten
   føles for lang eller for kort.
2. **Test med skjermleser på ekte enheter** (VoiceOver på iPhone, TalkBack på
   Android). Annonseringer og fokus er verifisert i Chrome, men ikke med en
   faktisk skjermleser.
3. **Migrer v1 til v2** når utprøvingen er god: la `/` og v1-rutene sende til
   `/v2`, flytt v2 opp til roten, og fjern v1-koden. v1-nøklene i localStorage
   kan ligge urørt; v2 bruker egne nøkler.
4. **Rydd i det delte oppsettet ved migrering**: `.btn-primary` i
   `src/app.css` har for svak kontrast (hvit på emerald-500, 2,5:1). v2
   overstyrer den i sin layout; ved migrering bør overstyringen flyttes inn i
   `app.css`. Vurder også `lang="nb"` i `src/app.html`.

## Migrering (november 2026) ✅

- `src/routes/v2/*` → `src/routes/(app)/*` (fortsatt `ssr = false`); v1-rutene
  i `(app)` slettet. `(info)` (`om`, `personvern`) er uendret og serverrendret.
- `src/lib/v2/*` → `src/lib/*`, `#lib/v2/…` → `#lib/…`. v1-komponentene
  `Challenge`, `GuidedSteps`, `BackButton` og `utils.ts` slettet;
  `generateGuidedSteps` lever videre som `src/lib/big-steps.ts` med injisert
  `rng`. `AnswerButton`, `BackLink`, `ConfettiOnClick` og `Modal` gjenbrukes.
- `[...legacy]`-ruten sender `/v2/…` til `/…` og v1-URL-er
  (`/multiplication/time/2`, `/big-multiplication/lett/…`) til startskjermen
  for operasjonen.
- `.btn-primary`-kontrasten og cursor-regelen ligger i `src/app.css`;
  `lang="nb"` i `app.html`.
- v1-dataene i localStorage oversettes én gang ved første oppstart
  (`migrate-v1.ts`) inn i spilleren som opprettes, og nøklene slettes. v1 hadde
  livstidstellere `correct`/`incorrect` og tenketiden på siste riktige svar,
  per retning. Begge retninger slås sammen (deling: 21 : 3 og 21 : 7).
  Aldri spurt → `new`; spurt → `learning` (ingen intro, svaralternativer til
  to riktige); minst 5 riktige, høyst 20 % feil og tenketid under 3 s →
  `known` (tre riktige i `recent`). `selected*Tables` blir «Velg selv»-valget.
  Bare regnearter spilleren ikke har øvd på røres. Feilklassifisering retter
  seg selv: `known` ryker ved første feil, `learning` blir `known` etter tre
  raske riktige.
