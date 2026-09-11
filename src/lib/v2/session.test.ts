import { describe, expect, it } from 'vitest';

import { allFacts, parseFactId, type FactId } from './facts';
import { applyAttempt, markIntroduced, newRecord, type FactRecord } from './mastery';
import { seededRng } from './rng';
import { SCHEDULER } from './scheduler';
import {
	createSession,
	decideInput,
	INTRO_RETRY_TEXT,
	nearlyKnownIn,
	reduce,
	type SessionConfig,
	type SessionEvent,
	type SessionState
} from './session';

const deps = { rng: seededRng(42) };

function config(over: Partial<SessionConfig> = {}): SessionConfig {
	return {
		op: 'multiplication',
		mode: { kind: 'path' },
		limit: { kind: 'time', seconds: 60 },
		answerMode: 'auto',
		...over
	};
}

function freshRecords(op: SessionConfig['op'] = 'multiplication') {
	const records: Record<FactId, FactRecord> = {};
	for (const f of allFacts(op)) records[f.id] = newRecord(f.id);
	return records;
}

function started(over: Partial<SessionConfig> = {}, records = freshRecords()): SessionState {
	return reduce(createSession(config(over), records, 0), { type: 'start', at: 1000 }, deps);
}

const answer = (value: number, at = 2000): SessionEvent => ({
	type: 'answer',
	value,
	thinkMs: 1200,
	at
});
const cont = (at = 3000): SessionEvent => ({ type: 'continue', at });

/** Answers the current item correctly and continues, whatever phase it is in. */
function solve(state: SessionState): SessionState {
	const item = state.item!;
	if (state.phase === 'intro-show') state = reduce(state, { type: 'ready' }, deps);
	state = reduce(state, answer(item.display.answer), deps);
	expect(state.phase).toBe('feedback');
	return reduce(state, cont(), deps);
}

function learningRecords() {
	const records = freshRecords();
	for (const id of ['m:1x2', 'm:2x2', 'm:2x3', 'm:2x4']) {
		records[id] = applyAttempt(
			newRecord(id),
			{ kind: 'scored', ok: true, thinkMs: 2000, typed: true, at: 0 },
			0
		);
	}
	return records;
}

/** learning facts answered correctly twice in a row: auto mode shows the numpad */
function rehearsedRecords() {
	const records = learningRecords();
	for (const id of ['m:1x2', 'm:2x2', 'm:2x3', 'm:2x4']) {
		records[id] = applyAttempt(
			records[id],
			{ kind: 'scored', ok: true, thinkMs: 2000, typed: false, at: 1 },
			1
		);
	}
	return records;
}

describe('start and intro', () => {
	it('a fresh learner starts with an intro of the first fact in the path, using buttons', () => {
		const s = started();
		expect(s.phase).toBe('intro-show');
		expect(s.item).toMatchObject({ id: 'm:1x2', kind: 'intro', input: 'buttons' });
		expect(s.item!.alternatives).toHaveLength(3);
		expect(s.startedAt).toBe(1000);
	});

	it('ready covers the fact; a correct copy marks it introducing and counts as an item', () => {
		let s = reduce(started(), { type: 'ready' }, deps);
		expect(s.phase).toBe('intro-copy');
		s = reduce(s, answer(2, 2500), deps);
		expect(s.phase).toBe('feedback');
		expect(s.records['m:1x2'].status).toBe('introducing');
		expect(s.records['m:1x2'].introducedAt).toBe(2500);
		expect(s.stats.itemsDone).toBe(1);
		expect(s.stats.newLearned).toEqual([]);
	});

	it('a wrong copy shows the fact again without touching the record', () => {
		let s = reduce(started(), { type: 'ready' }, deps);
		const before = s.records['m:1x2'];
		s = reduce(s, answer(4), deps);
		expect(s.phase).toBe('intro-show');
		expect(s.feedbackText).toBe(INTRO_RETRY_TEXT);
		expect(s.records['m:1x2']).toBe(before);
		expect(s.stats.errors).toBe(0);
	});

	it('after the intro, the same fact is drilled next (not another intro)', () => {
		const s = solve(started());
		expect(s.phase).toBe('drill');
		expect(s.item).toMatchObject({ id: 'm:1x2', kind: 'drill' });
	});
});

describe('big-table wizard intro', () => {
	it('introDone marks the fact introducing and counts one item, like a copy', () => {
		let s = started({ op: 'big-multiplication' }, freshRecords('big-multiplication'));
		expect(s.phase).toBe('intro-show');
		const id = s.item!.id;
		s = reduce(s, { type: 'introDone', at: 4242 }, deps);
		expect(s.phase).toBe('feedback');
		expect(s.records[id].status).toBe('introducing');
		expect(s.records[id].introducedAt).toBe(4242);
		expect(s.stats.itemsDone).toBe(1);
		s = reduce(s, cont(), deps);
		expect(s.item!.id).toBe(id);
		expect(s.phase).toBe('drill');
	});

	it('introDone is ignored outside intro-show', () => {
		const s = started({ mode: { kind: 'tables', tables: [2] } }, learningRecords());
		expect(s.phase).toBe('drill');
		expect(reduce(s, { type: 'introDone', at: 1 }, deps)).toBe(s);
	});
});

describe('drill', () => {
	it('correct → feedback → continue → next item; stats and promotion tracked', () => {
		let s = solve(started());
		expect(s.item!.id).toBe('m:1x2');
		s = reduce(s, answer(2), deps);
		expect(s.phase).toBe('feedback');
		expect(s.records['m:1x2'].status).toBe('learning');
		expect(s.stats).toMatchObject({ itemsDone: 2, correctFirstTry: 1, errors: 0 });
		expect(s.stats.newLearned).toEqual(['m:1x2']);
		s = reduce(s, cont(), deps);
		expect(['intro-show', 'drill']).toContain(s.phase);
		expect(s.item!.index).toBe(2);
	});

	it('uses the numpad after two correct in auto mode, buttons when overridden', () => {
		const once = started({ mode: { kind: 'tables', tables: [2] } }, learningRecords());
		expect(once.phase).toBe('drill');
		expect(once.item!.input).toBe('buttons');

		const s = started({ mode: { kind: 'tables', tables: [2] } }, rehearsedRecords());
		expect(s.phase).toBe('drill');
		expect(s.item!.input).toBe('numpad');
		expect(s.item!.alternatives).toBeNull();

		const b = started(
			{ mode: { kind: 'tables', tables: [2] }, answerMode: 'buttons' },
			rehearsedRecords()
		);
		expect(b.item!.input).toBe('buttons');
		expect(b.item!.alternatives).toHaveLength(3);
	});

	it('a numpad answer is recorded as typed with the think time the UI measured', () => {
		let s = started({ mode: { kind: 'tables', tables: [2] } }, rehearsedRecords());
		const item = s.item!;
		expect(item.input).toBe('numpad');
		s = reduce(s, { type: 'answer', value: item.display.answer, thinkMs: 1875, at: 5000 }, deps);
		expect(s.records[item.id].recent.at(-1)).toMatchObject({ ok: true, typed: true, ms: 1875 });
	});

	it('records becameKnown when a fact is promoted', () => {
		const records = learningRecords();
		// two fast correct already; the third promotes
		records['m:2x3'] = applyAttempt(
			records['m:2x3'],
			{ kind: 'scored', ok: true, thinkMs: 1000, typed: true, at: 0 },
			1
		);
		let s = started({ mode: { kind: 'tables', tables: [2] } }, records);
		// drive until m:2x3 comes up
		for (let i = 0; i < 40 && s.item!.id !== 'm:2x3'; i++) s = solve(s);
		expect(s.item!.id).toBe('m:2x3');
		s = reduce(s, answer(6), deps);
		expect(s.records['m:2x3'].status).toBe('known');
		expect(s.stats.becameKnown).toEqual(['m:2x3']);
	});
});

describe('error correction with modelling', () => {
	function errored() {
		let s = started({ mode: { kind: 'tables', tables: [2] } }, learningRecords());
		const item = s.item!;
		s = reduce(s, answer(item.display.answer + 1), deps);
		return { s, item };
	}

	it('wrong → error-model with a gentle message, error recorded, re-queued 2–4 items later', () => {
		const { s, item } = errored();
		expect(s.phase).toBe('error-model');
		expect(s.item!.errored).toBe(true);
		expect(s.feedbackText).not.toMatch(/feil/i);
		const r = s.records[item.id];
		expect(r.errors).toBe(1);
		expect(r.recent.at(-1)).toMatchObject({ ok: false });
		expect(s.stats.errors).toBe(1);
		expect(s.requeue).toHaveLength(1);
		expect(s.requeue[0].id).toBe(item.id);
		expect(s.requeue[0].dueIndex).toBeGreaterThanOrEqual(item.index + SCHEDULER.REQUEUE_MIN);
		expect(s.requeue[0].dueIndex).toBeLessThanOrEqual(item.index + SCHEDULER.REQUEUE_MAX);
	});

	it('continue → error-copy; a correct copy is not evidence but counts as an item', () => {
		const { s: s0, item } = errored();
		const s1 = reduce(s0, cont(), deps);
		expect(s1.phase).toBe('error-copy');
		const s2 = reduce(s1, answer(item.display.answer), deps);
		expect(s2.phase).toBe('feedback');
		const r = s2.records[item.id];
		expect(r.recent.filter((x) => x.ok)).toHaveLength(1); // only the pre-existing one
		expect(r.recent.filter((x) => !x.ok)).toHaveLength(1);
		expect(r.status).toBe('learning');
		expect(s2.stats.itemsDone).toBe(1);
		expect(s2.stats.correctFirstTry).toBe(0);
	});

	it('a wrong copy goes back to error-model without a second error', () => {
		const { s: s0, item } = errored();
		const s1 = reduce(s0, cont(), deps);
		const s2 = reduce(s1, answer(item.display.answer + 2), deps);
		expect(s2.phase).toBe('error-model');
		expect(s2.records[item.id].errors).toBe(1);
		expect(s2.stats.errors).toBe(1);
	});

	it('the errored fact is re-served within 2–4 items', () => {
		const { s: s0, item } = errored();
		let s = reduce(
			reduce(reduce(s0, cont(), deps), answer(item.display.answer), deps),
			cont(),
			deps
		);
		const seen: FactId[] = [];
		while (seen.length < SCHEDULER.REQUEUE_MAX && s.phase !== 'summary') {
			seen.push(s.item!.id);
			if (s.item!.id === item.id) break;
			s = solve(s);
		}
		expect(seen).toContain(item.id);
		expect(seen.indexOf(item.id)).toBeGreaterThanOrEqual(SCHEDULER.REQUEUE_MIN - 1);
	});

	it('the copy is typed from memory in auto mode, even for a fact that had buttons', () => {
		const records = freshRecords();
		for (const id of ['m:1x2', 'm:2x2', 'm:2x3', 'm:2x4']) {
			records[id] = markIntroduced(newRecord(id), 0, 0);
		}
		let s = started({ mode: { kind: 'tables', tables: [2] } }, records);
		expect(s.item!.input).toBe('buttons');
		const item = s.item!;
		s = reduce(s, answer(item.display.answer + 1), deps);
		s = reduce(s, cont(), deps);
		expect(s.phase).toBe('error-copy');
		expect(s.item!.input).toBe('numpad');
		expect(s.item!.alternatives).toBeNull();
		// a wrong typed copy models again, and the copy stays typed
		s = reduce(s, answer(item.display.answer + 2), deps);
		expect(s.phase).toBe('error-model');
		s = reduce(s, cont(), deps);
		expect(s.item!.input).toBe('numpad');
	});

	it('reshuffles the buttons for the copy', () => {
		let s = started(
			{ mode: { kind: 'tables', tables: [2] }, answerMode: 'buttons' },
			learningRecords()
		);
		const item = s.item!;
		s = reduce(s, answer(item.display.answer + 1), deps);
		s = reduce(s, cont(), deps);
		expect([...s.item!.alternatives!].sort()).toEqual([...item.alternatives!].sort());
	});
});

describe('hints', () => {
	it('a hinted correct answer is not evidence; hints are counted', () => {
		let s = started({ mode: { kind: 'tables', tables: [2] } }, learningRecords());
		const item = s.item!;
		const before = s.records[item.id];
		s = reduce(s, { type: 'hint', at: 1500 }, deps);
		expect(s.item!.hintLevel).toBe(1);
		expect(s.stats.hintsUsed).toBe(1);
		expect(s.records[item.id].hints).toBe(1);
		s = reduce(s, answer(item.display.answer), deps);
		expect(s.records[item.id].recent).toEqual(before.recent);
		expect(s.records[item.id].status).toBe(before.status);
	});
});

describe('manual table selection', () => {
	it('never serves a fact outside the selected tables, across a whole session', () => {
		let s = started({ mode: { kind: 'tables', tables: [7] }, limit: { kind: 'count', items: 15 } });
		const seen = new Set<FactId>();
		while (s.phase !== 'summary') {
			seen.add(s.item!.id);
			s = solve(s);
		}
		expect(seen.size).toBeGreaterThan(1);
		for (const id of seen) {
			const f = parseFactId(id);
			expect(f.a === 7 || f.b === 7, id).toBe(true);
		}
	});

	it('table 10 is a valid selection', () => {
		const s = started({ mode: { kind: 'tables', tables: [10] } });
		expect(s.item).not.toBeNull();
		expect(parseFactId(s.item!.id).b).toBe(10);
	});
});

describe('limits', () => {
	it('timeUp ends the session from any phase', () => {
		const s = reduce(started(), { type: 'timeUp', at: 9999 }, deps);
		expect(s.phase).toBe('summary');
		expect(s.endedAt).toBe(9999);
		expect(reduce(s, answer(2), deps)).toBe(s);
	});

	it('a count limit ends the session after exactly N items (intro + copy counts as one)', () => {
		let s = started({ limit: { kind: 'count', items: 3 } });
		let items = 0;
		while (s.phase !== 'summary' && items < 10) {
			s = solve(s);
			items++;
		}
		expect(s.phase).toBe('summary');
		expect(s.stats.itemsDone).toBe(3);
	});

	it('an empty pool ends immediately', () => {
		const s = started({ mode: { kind: 'tables', tables: [] } });
		// tables: [] falls back to... nothing selected means an empty pool in the reducer
		expect(s.phase).toBe('summary');
	});
});

describe('helpers', () => {
	it('decideInput: alternatives until two correct in a row without a hint, then the numpad', () => {
		const ok = (at: number) => ({
			kind: 'scored' as const,
			ok: true,
			thinkMs: 2000,
			typed: false,
			at
		});
		const fresh = newRecord('m:2x3');
		const introduced = markIntroduced(fresh, 0, 0);
		const once = applyAttempt(introduced, ok(1), 1);
		const twice = applyAttempt(once, ok(2), 2);
		const hintedTwice = applyAttempt(
			once,
			{ kind: 'hinted', ok: true, thinkMs: 2000, typed: false, at: 2 },
			2
		);
		const slipped = applyAttempt(
			twice,
			{ kind: 'scored', ok: false, thinkMs: 2000, typed: true, at: 3 },
			3
		);
		const known = applyAttempt(twice, ok(3), 3);

		expect(decideInput(fresh, 'auto')).toBe('buttons');
		expect(decideInput(introduced, 'auto')).toBe('buttons');
		expect(once.status).toBe('learning');
		expect(decideInput(once, 'auto')).toBe('buttons');
		expect(decideInput(twice, 'auto')).toBe('numpad');
		// a hinted answer is not scored, so it does not complete the streak
		expect(decideInput(hintedTwice, 'auto')).toBe('buttons');
		expect(known.status).toBe('known');
		expect(decideInput(known, 'auto')).toBe('numpad');
		// one wrong brings the alternatives back
		expect(decideInput(slipped, 'auto')).toBe('buttons');
		expect(decideInput(fresh, 'numpad')).toBe('numpad');
		expect(decideInput(known, 'buttons')).toBe('buttons');
	});

	it('nearlyKnownIn lists learning facts with two recent correct answers', () => {
		const records = learningRecords();
		records['m:2x3'] = applyAttempt(
			records['m:2x3'],
			{ kind: 'scored', ok: true, thinkMs: 5000, typed: true, at: 0 },
			1
		);
		const s = createSession(config(), records, 0);
		expect(nearlyKnownIn(s)).toEqual(['m:2x3']);
	});

	it('division sessions display product : factor', () => {
		const s = started({ op: 'division' }, freshRecords('division'));
		expect(s.item!.display.symbol).toBe(':');
		expect(parseFactId(s.item!.id).op).toBe('division');
	});
});
