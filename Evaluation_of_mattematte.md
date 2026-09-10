I've read through the whole thing (SvelteKit, mattematte.no: basic ×/÷ tables 1–9 plus an 11–19 "big table" with a guided step-by-step mode). It's a clean, friendly little app. Here's how it holds up against the research, starting with the good news.

What already matches the evidence
Short, distributed sessions. The 30s / 1 / 2-minute options and the "practice while brushing your teeth" tip are exactly what the spaced-practice studies (Schutte et al. 2015) recommend: same total time, split into small daily bursts.
Low-stakes timing. The timer is visible (which one study found reduces anticipatory anxiety), the score is private, there's no leaderboard, and the wrap-up frames it as "correct per minute" — essentially a fluency probe, not a graded test. That's on the right side of the timed-test debate.
Immediate feedback with retry. A wrong answer keeps the same task until it's solved, so errors are corrected right away rather than skipped.
The guided mode for 11–19 is a genuine worked-example/modeling flow (closest thing in the app to Cover-Copy-Compare), and the "hint" ladder in hard mode is a nice fading of support.
The distractors are thoughtful: neighbor products (A×(B±1)) for tables, and same-last-digit distractors for the big table so the trick can't be gamed.
Where it falls short of the research

1. The adaptive selection is barely adaptive, and the "remembers what you get wrong" claim on the About page isn't really true. In pickRandomQuestion the weight is thinkTime + correct + incorrect with all sensitivities at 1. thinkTime is in milliseconds (starts at 3500), so it dominates completely: an item answered wrong ten times gets +10 on a score of ~3500, i.e. a ~0.3% bump. Two further problems:

correct is added to the weight, so more correct answers make an item slightly more likely, not less. That's the wrong sign.
thinkTime is only updated on a correct answer, so a fact the child keeps getting wrong never gets a stronger weight from that either.

The net effect is close to uniform random with a mild tilt toward slow facts. Nothing prevents the same fact being asked twice in a row, and nothing tracks mastery.

2. It's recognition, not retrieval. Three tap-to-choose alternatives means a child can eliminate, guess, and after one wrong tap has a 50/50 shot. The research on flashcard-style retrieval (Ophuis-Cox et al. 2023) and the fluency meta-analyses assume the child produces the answer. For struggling kids in particular, multiple choice masks whether the fact is actually retrievable.

3. No modeling of the correct answer after an error. Currently a wrong tap gives "Prøv igjen!" and another guess. Codding, Burns & Lukito's component analysis is blunt on this: practice without modeling had essentially zero effect (φ ≈ .00), while practice with modeling was among the strongest components. Showing "7 × 8 = 56", having the child re-enter it, and then re-asking it a few items later is the single biggest gap.

4. No high-success ratio for struggling learners. Incremental Rehearsal works because ~90% of what a child sees is already known, with new facts drip-fed in. If a struggling kid selects table 7, they get 100% unknown facts and a stream of "Prøv igjen". Given that low-skill students need roughly twice the repetitions to retain a fact (Burns et al. 2015), the app has no way to schedule that.

5. No conceptual layer for the basic tables. The big-table mode has scaffolding; the 1–9 tables (where struggling kids actually live) have none: no arrays, no skip-counting, no derived-fact hints ("6×8 is 5×8 + 8"). That's the "teach for meaning first" half of the two-pronged approach missing entirely. The "add and tack" trick for 11–19 is also a mnemonic rather than a conceptual derivation, which is fine for that audience but worth knowing.

6. No guidance on order, and commutativity is ignored. 3×7 and 7×3 are separate items with separate stats, and "table 3" only ever shows 3×n, so selecting one table never surfaces the commuted fact. The app also doesn't suggest the strategy-based progression (2s, 5s, 10s → squares → derive the rest); table 10 isn't even selectable, though it's one of the best anchors.

7. No progress visibility. Data is persisted per fact in localStorage but never shown. A parent or teacher can't see which facts are weak, and the child gets no sense of mastery growing. The IES guide's "monitor progress" recommendation isn't served.

Prioritized changes
Fix the scheduler. Normalize think time to seconds, subtract a term for recent correct streak, add a much larger term for recent errors, and exclude the last 2–3 items asked. A simple mastery state per fact (new → learning → known) plus a target mix of ~80–90% known items would get you to something IR-like. Consider counting a fact as "known" only when answered correctly and fast (e.g. < 2–3s) on separate occasions.
After an error, show the full fact and require re-entry, then re-queue it 2–4 items later. Cheap, and it's the highest-evidence component you're missing.
Add a typed-answer (numpad) mode, at least as an option, keeping the three-button mode for younger kids.
Link commuted facts (share stats between A×B and B×A, and include B×A when table A is selected).
Add a strategy hint per fact for tables 1–10, reusing your guided-steps pattern: doubles, "×5 is half of ×10", "×9 is ×10 minus one group", plus an array picture. Even one tap-to-reveal hint would move the basic mode from pure drill to strategy-supported drill.
A recommended path and a progress screen (10×10 grid colored by mastery). Also give parents a way to reset.
Optionally an untimed mode for kids the timer stresses, though the evidence suggests your current low-stakes framing is already acceptable.

Two small code notes while I was in there: selectedTables comes back from localStorage as a comma-separated string ("2,3"), and you pass it around as string | number[] to compensate; parsing it once at load would simplify things. And the sensitivity object exists but is never tuned, which is why the weighting issue slipped through — a unit test asserting that a fact with many errors is sampled more often than a mastered one would have caught it.
