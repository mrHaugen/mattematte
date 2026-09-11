# mattematte.no

Norsk nettapp for å øve gangetabellen og deletabellen, laget for barn, også de
som strever med matte. Ingen kontoer, ingen server: alt lagres i nettleseren
på enheten.

- **v1** ligger på `/`, `/multiplication`, `/division` og `/big-multiplication`
  og er uendret.
- **v2** ligger på `/v2` og bygger på forskningen om hvordan barn lærer
  multiplikasjonsfakta. Når v2 er prøvd ut, migreres v1.

## Hva v2 gjør annerledes

Grunnlaget står i
[The_Best_Evidence-Based_Ways_to_Teach_Multiplication_Facts.md](The_Best_Evidence-Based_Ways_to_Teach_Multiplication_Facts.md),
vurderingen av v1 i [Evaluation_of_mattematte.md](Evaluation_of_mattematte.md)
og spesifikasjonen i [V2_SPEC.md](V2_SPEC.md).

- **Læringssti**: appen velger regnestykkene selv i forskningsrekkefølgen
  (2, 10, 5, 1, kvadrattall, 3, 4, 6, 9, 7, 8). Barnet kan også velge tabeller
  selv.
- **Høy suksessrate**: maks to nye regnestykker om gangen, blandet med det
  barnet allerede kan (inspirert av Incremental Rehearsal).
- **Introduksjon før drill**: et nytt regnestykke vises ferdig utregnet med
  strategi og prikkebilde, dekkes til, og skrives inn av barnet.
- **Modellering etter feil**: et feil svar viser hele regnestykket, barnet
  skriver det inn, og det kommer tilbake 2–4 oppgaver senere.
- **Hint** med regnestrategier («5 · 8 pluss 8») som aldri røper svaret.
- **Gjenhenting**: flervalg med tre svaralternativer for nye regnestykker,
  tastatur når barnet begynner å kunne dem.
- **Fremgang**: rutenett per regneart, detaljer per regnestykke og nullstilling.
- **Lokale profiler** så søsken kan dele en enhet. Ingen oppsett: man kan øve
  med en gang og gi spilleren navn senere.

## Utvikling

Krever Node 22 eller nyere og pnpm.

```bash
pnpm install
pnpm dev          # utviklingsserver på http://localhost:5173
pnpm test         # vitest
pnpm check        # svelte-check og TypeScript
pnpm lint         # prettier og eslint
pnpm audit:code   # fallow: statisk analyse av endrede filer
pnpm build        # produksjonsbygg for Vercel
```

## Struktur

```
src/lib/components/     v1-komponenter og v1-logikk (utils.ts)
src/lib/v2/             v2-logikk uten nettleseravhengigheter, med tester
  facts.ts              regnestykker, kanoniske id-er, læringssti
  mastery.ts            status per regnestykke: new → introducing → learning → known
  scheduler.ts          valg av neste oppgave
  session.ts            øktens tilstandsmaskin
  strategies.ts         hint, utregninger og prikkebilder
  spoken.ts             tekst for skjermlesere
  storage.ts            versjonert lagring bak et adaptergrensesnitt
src/lib/v2/components/  v2-komponenter
src/routes/v2/          v2-sider (klientrendret)
```

## Personvern

Appen lagrer ingen personopplysninger på en server. Profiler og fremgang ligger
i nettleserens localStorage. Besøk telles anonymt med Plausible. Se `/personvern`.
