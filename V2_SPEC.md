# mattematte.no v2 — Implementation spec

Goal: make the multiplication/division trainer measurably better for children who
struggle with math, by aligning it with the research on fact fluency
(explicit modeling after errors, high-success incremental rehearsal, true retrieval
practice, strategy hints, commutativity, and progress monitoring).

Keep everything that already works: the calm mobile-first UI, the short session
lengths, the private "correct per minute" summary, the playful feedback, and the
guided/hint modes for the 11–19 table. No leaderboards, no public scores, no
penalties for wrong answers.

Work in phases. Each phase must leave the app working, tested, and committable.
Do not start a phase until the previous one is reviewed.

---

## Phase 1 — Fix the scheduler (the core of "adaptivity")

### Problem (current `Questions.pickRandomQuestion` in `src/lib/components/utils.ts`)

- Weight = `thinkTime + correct + incorrect` with `thinkTime` in **milliseconds**
  (default 3500). Correct/incorrect counts are therefore irrelevant (±1 on ~3500).
- `correct` is _added_, so mastered facts become slightly _more_ likely. Wrong sign.
- `thinkTime` is only updated on correct answers, so repeated errors never raise a
  fact's weight.
- The same fact can be asked twice in a row. No mastery tracking. No spacing.

### Requirements

1. Introduce a per-fact record:
   ```ts
   interface FactRecord {
   	a: number;
   	b: number;
   	answer: number; // canonical: a <= b for multiplication
   	status: 'new' | 'learning' | 'known';
   	recentResults: boolean[]; // last ~5 attempts, true = correct
   	avgThinkMs: number; // exponential moving average, seconds ok
   	lastAskedIndex: number; // item counter, for spacing
   }
   ```
2. Mastery rules (make thresholds constants, easy to tune):
   - `known`: last 3 results correct AND avgThinkMs < 3000.
   - `learning`: at least one attempt, not yet known.
   - Demote `known` → `learning` after any error.
3. Selection (Incremental-Rehearsal-inspired):
   - Build the pool from the tables the child selected (see commutativity, Phase 3).
   - Each item is drawn from a target mix: **~80% from `known` + `learning`
     items that are due, ~20% `new`**, so the child mostly sees things they can do.
     If there are no known items yet (a brand-new learner) fall back to a slower
     drip: introduce at most **2 new facts** at a time, cycling them with anything
     already learning.
   - Within a bucket, weight by weakness: `w = 1 + 3*recentErrors + avgThinkSec`.
   - Never re-ask an item that was among the last **3** asked, unless the pool is
     smaller than 4.
   - After an error, the same fact must reappear **2–4 items later** (re-queue).
4. Persist records in `localStorage` under a versioned key (`mm:v2:<operation>`),
   migrating nothing from v1 (just start fresh; keep v1 keys untouched).
5. Tests (vitest, in `utils.test.ts`):
   - A fact with many recent errors is sampled far more often than a known fact.
   - The last 3 asked are never repeated when the pool is large enough.
   - An errored fact reappears within 2–4 items.
   - Mastery promotion/demotion rules.
   - Brand-new learner sees at most 2 new facts until one becomes `learning`.

---

## Phase 2 — Error correction with modeling (highest-evidence gap)

Research finding: practice _without_ modeling of the correct answer has ~zero
effect; practice _with_ modeling is among the strongest components.

### Requirements

1. After a wrong answer in the standard (3-button) mode:
   - Show the full fact clearly, e.g. **7 × 8 = 56**, with the correct button
     highlighted, for ~1.5 s (respect `prefers-reduced-motion`).
   - Then re-present the same fact with the buttons reshuffled so the child answers
     it correctly before moving on. That answer is _not_ counted as "known"
     evidence (it's a copy), but the error is recorded.
   - Re-queue the fact per Phase 1 rule 3.
2. Keep the current tone: "Nesten! 7 × 8 = 56" style messages. Never negative.
3. Guided mode for 11–19 already models each step; leave its logic, but apply the
   same "show the correct value, then continue" behaviour when a step is missed
   instead of a bare retry.

---

## Phase 3 — Commutativity and table selection

1. Store multiplication facts canonically (`a <= b`) so 3×7 and 7×3 share one
   record. Display randomly as `a×b` or `b×a`.
2. When the child selects table N, the pool includes every fact where **either**
   factor is N (so selecting "3" also surfaces 7×3).
3. Add table 10 to the selectable tables (it is a key anchor fact family).
4. Division: keep `answer × divisor` pairing as is, but link each division fact to
   its multiplication fact family for the progress grid.

---

## Phase 4 — Strategy hints for tables 1–10

Reuse the existing hint/"Vis hint" pattern from hard mode. One tap reveals a
strategy line, in Norwegian, tailored to the fact. Never reveals the final answer.
Examples (implement as a small rule table, first match wins):

| Fact family | Hint pattern                                         |
| ----------- | ---------------------------------------------------- |
| ×1          | "1 gruppe med N er bare N"                           |
| ×2          | "Dobbelt: N + N"                                     |
| ×4          | "Dobbelt av dobbelt: 2×N = …, så dobbelt igjen"      |
| ×5          | "Halvparten av 10×N"                                 |
| ×9          | "10×N minus N"                                       |
| ×10         | "Sett en 0 bak N"                                    |
| ×3          | "2×N pluss N"                                        |
| ×6          | "5×N pluss N"                                        |
| ×7 / ×8     | "Bruk et nabofakta du kan: 5×N + 2×N" / "10×N − 2×N" |
| squares     | "Kvadrattall: tenk på en rute som er N×N"            |

Also add an optional array picture (an N×M grid of dots, SVG) behind a second tap.
Keep it simple and fast; no animation required.

Hints are logged: if a fact needed a hint, it does not count toward `known`.

---

## Phase 5 — Progress screen and recommended path

1. `/progress` (Norwegian: "Fremgang"): a 10×10 grid coloured by status
   (grey = new, amber = learning, green = known). Tap a cell to see avg time and
   recent results. Separate tabs for multiplication, division, big table.
2. A "Reset" button per operation with a confirmation.
3. On the table-selection screen, show a suggested order and mark tables as
   "Anbefalt neste" based on progress: **2, 10, 5 → 1, 0(skip) → squares →
   3, 4 → 6, 9 → 7, 8**. Purely advisory; the child can still pick anything.
4. Summary screen after a session: add "N nye fakta lært" and "N fakta nesten
   sikre" alongside the existing correct-per-minute number.

---

## Phase 6 — Typed-answer (numpad) mode (optional)

Add a mode toggle: **Velg svar** (current 3 buttons) / **Skriv svar** (on-screen
numpad, large keys, Enter to submit). Typed mode is stronger retrieval practice
and should be the recommended mode once a table is mostly `learning`/`known`.
Error handling identical to Phase 2.

---

## Non-goals for v2

- Accounts, sync, or any server-side storage.
- Sound.
- Changing the visual design language.

## Code hygiene to fix along the way

- `selectedTables` is read from `localStorage` as a comma-separated string and
  passed around as `string | number[]`. Parse once at load; store as JSON.
- Move scheduling logic out of the `Questions` class into a pure module
  (`scheduler.ts`) with no browser dependencies so it is fully unit-testable.
- Keep Svelte 5 runes style consistent with the existing code.
