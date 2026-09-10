import { describe, expect, it } from 'vitest';

import { allFacts, pathOrder, tableFacts, type FactId } from './facts';
import { applyAttempt, markIntroduced, newRecord, type FactRecord } from './mastery';
import { seededRng, type Rng } from './rng';
import {
	buckets,
	consumeRequeue,
	pickNext,
	requeueIndexFor,
	SCHEDULER,
	weightOf,
	type Requeue,
	type SchedulerContext
} from './scheduler';

const OP = 'multiplication';

function freshRecords(): Record<FactId, FactRecord> {
	const records: Record<FactId, FactRecord> = {};
	for (const f of allFacts(OP)) records[f.id] = newRecord(f.id);
	return records;
}

function ctxWith(over: Partial<SchedulerContext> & { rng?: Rng } = {}): SchedulerContext {
	const pool = over.pool ?? allFacts(OP).map((f) => f.id);
	return {
		records: over.records ?? freshRecords(),
		pool,
		order: over.order ?? pathOrder(OP).filter((id) => pool.includes(id)),
		history: over.history ?? [],
		requeue: over.requeue ?? [],
		itemIndex: over.itemIndex ?? 0,
		lastKind: over.lastKind ?? null,
		drillsSinceIntro: over.drillsSinceIntro ?? 0,
		rng: over.rng ?? seededRng(1)
	};
}

function known(id: FactId, at = 0): FactRecord {
	let r = newRecord(id);
	for (let i = 0; i < 3; i++) {
		r = applyAttempt(r, { kind: 'scored', ok: true, thinkMs: 1200, typed: true, at }, i);
	}
	return r;
}

function learning(id: FactId): FactRecord {
	return applyAttempt(
		markIntroduced(newRecord(id), 0, 0),
		{ kind: 'scored', ok: true, thinkMs: 2000, typed: true, at: 0 },
		1
	);
}

function withErrors(id: FactId, n: number): FactRecord {
	let r = learning(id);
	for (let i = 0; i < n; i++) {
		r = applyAttempt(r, { kind: 'scored', ok: false, thinkMs: 4000, typed: true, at: 0 }, 2 + i);
	}
	return r;
}

/** Runs the scheduler like a session would: records status is fixed, only bookkeeping evolves. */
function simulate(ctx: SchedulerContext, n: number): FactId[] {
	const picked: FactId[] = [];
	let c = ctx;
	for (let i = 0; i < n; i++) {
		const p = pickNext(c);
		if (!p) break;
		picked.push(p.id);
		c = {
			...c,
			history: [...c.history, p.id],
			requeue: consumeRequeue(c.requeue, p.id),
			itemIndex: c.itemIndex + 1,
			lastKind: p.kind,
			drillsSinceIntro: p.kind === 'intro' ? 0 : c.drillsSinceIntro + 1,
			records: {
				...c.records,
				[p.id]: { ...c.records[p.id], lastAskedIndex: c.itemIndex }
			}
		};
	}
	return picked;
}

describe('weightOf', () => {
	it('grows with recent errors and think time, and with time since last asked', () => {
		const base = known('m:2x3');
		expect(weightOf(withErrors('m:2x3', 2), 10)).toBeGreaterThan(weightOf(base, 10));
		const slow = { ...base, avgThinkMs: 2900 };
		expect(weightOf(slow, 10)).toBeGreaterThan(weightOf(base, 10));
		const stale = { ...base, lastAskedIndex: 0 };
		const fresh = { ...base, lastAskedIndex: 19 };
		expect(weightOf(stale, 20)).toBeGreaterThan(weightOf(fresh, 20));
	});
});

describe('pickNext: weakness', () => {
	// A pool of 2 keeps the no-repeat window off, so every draw is a free comparison.
	function share(records: Record<FactId, FactRecord>, pool: FactId[], target: FactId): number {
		let hits = 0;
		const rng = seededRng(21);
		for (let i = 0; i < 1000; i++) {
			if (pickNext(ctxWith({ records, pool, rng, itemIndex: 10 }))?.id === target) hits++;
		}
		return hits / 1000;
	}

	it('within a bucket, samples a fact with recent errors far more often than a clean one', () => {
		const records = freshRecords();
		records['m:2x3'] = { ...withErrors('m:2x3', 3), lastAskedIndex: 5 };
		records['m:2x4'] = { ...learning('m:2x4'), lastAskedIndex: 5 };
		expect(share(records, ['m:2x3', 'm:2x4'], 'm:2x3')).toBeGreaterThan(0.7);
	});

	it('prefers the learning bucket over the known bucket', () => {
		const records = freshRecords();
		records['m:2x3'] = { ...learning('m:2x3'), lastAskedIndex: 5 };
		records['m:2x4'] = { ...known('m:2x4'), lastAskedIndex: 5 };
		expect(share(records, ['m:2x3', 'm:2x4'], 'm:2x3')).toBeGreaterThan(0.55);
	});
});

describe('pickNext: no-repeat window', () => {
	it('never repeats any of the last 3 when the pool is large enough', () => {
		const records = freshRecords();
		const pool = tableFacts(OP, [2]);
		for (const id of pool) records[id] = known(id);
		const picked = simulate(ctxWith({ records, pool, drillsSinceIntro: 0 }), 200);
		for (let i = 3; i < picked.length; i++) {
			expect(picked.slice(i - 3, i)).not.toContain(picked[i]);
		}
	});

	it('ignores the window when the pool has fewer than 4 facts', () => {
		const records = freshRecords();
		const pool = ['m:2x3', 'm:2x4'];
		for (const id of pool) records[id] = known(id);
		const picked = simulate(ctxWith({ records, pool }), 20);
		expect(picked).toHaveLength(20);
		expect(new Set(picked)).toEqual(new Set(pool));
	});
});

describe('pickNext: re-queue', () => {
	it('serves a due re-queue even if it is inside the window', () => {
		const records = freshRecords();
		const pool = tableFacts(OP, [2]);
		for (const id of pool) records[id] = known(id);
		const requeue: Requeue[] = [{ id: 'm:2x5', dueIndex: 12 }];
		const c = ctxWith({
			records,
			pool,
			requeue,
			itemIndex: 12,
			history: ['m:2x5', 'm:2x6', 'm:2x7']
		});
		expect(pickNext(c)).toEqual({ id: 'm:2x5', kind: 'drill' });
	});

	it('does not serve a re-queue before it is due, and serves the earliest first', () => {
		const records = freshRecords();
		const pool = tableFacts(OP, [2]);
		for (const id of pool) records[id] = known(id);
		const requeue: Requeue[] = [
			{ id: 'm:2x5', dueIndex: 14 },
			{ id: 'm:2x9', dueIndex: 13 }
		];
		expect(pickNext(ctxWith({ records, pool, requeue, itemIndex: 12 }))?.id).not.toBe('m:2x5');
		expect(pickNext(ctxWith({ records, pool, requeue, itemIndex: 14 }))?.id).toBe('m:2x9');
	});

	it('requeueIndexFor lands 2–4 items later', () => {
		const rng = seededRng(3);
		for (let i = 0; i < 100; i++) {
			const due = requeueIndexFor(10, rng);
			expect(due).toBeGreaterThanOrEqual(10 + SCHEDULER.REQUEUE_MIN);
			expect(due).toBeLessThanOrEqual(10 + SCHEDULER.REQUEUE_MAX);
		}
	});
});

describe('pickNext: introducing new facts', () => {
	it('a brand-new learner: intro, drill, intro, then drills until one fact becomes learning', () => {
		let c = ctxWith();
		const kinds: string[] = [];
		const ids: FactId[] = [];
		for (let i = 0; i < 8; i++) {
			const p = pickNext(c)!;
			kinds.push(p.kind);
			ids.push(p.id);
			const r = c.records[p.id];
			c = {
				...c,
				records: {
					...c.records,
					[p.id]: p.kind === 'intro' ? markIntroduced(r, c.itemIndex, 0) : r
				},
				history: [...c.history, p.id],
				itemIndex: c.itemIndex + 1,
				lastKind: p.kind,
				drillsSinceIntro: p.kind === 'intro' ? 0 : c.drillsSinceIntro + 1
			};
		}
		expect(kinds.slice(0, 3)).toEqual(['intro', 'drill', 'intro']);
		expect(ids[0]).toBe('m:1x2');
		expect(ids[2]).toBe('m:2x2');
		// nothing becomes learning, so no third intro and never two intros in a row
		expect(kinds.filter((k) => k === 'intro')).toHaveLength(2);
		expect(buckets(c).introducing).toHaveLength(2);
		expect(new Set(ids)).toEqual(new Set(['m:1x2', 'm:2x2']));
	});

	it('introduces the next fact in path order once a slot frees up', () => {
		const records = freshRecords();
		records['m:1x2'] = learning('m:1x2');
		records['m:2x2'] = markIntroduced(newRecord('m:2x2'), 0, 0);
		const p = pickNext(ctxWith({ records, lastKind: 'drill', drillsSinceIntro: 1 }));
		expect(p).toEqual({ id: 'm:2x3', kind: 'intro' });
	});

	it('with enough drillable facts, intros are at least INTRO_GAP drills apart', () => {
		const records = freshRecords();
		for (const id of tableFacts(OP, [2])) records[id] = known(id);
		let c = ctxWith({ records });
		const kinds: string[] = [];
		for (let i = 0; i < 40; i++) {
			const p = pickNext(c)!;
			kinds.push(p.kind);
			c = {
				...c,
				records: {
					...c.records,
					[p.id]:
						p.kind === 'intro'
							? markIntroduced(c.records[p.id], c.itemIndex, 0)
							: // pretend the drill answered correctly so introducing facts become learning
								applyAttempt(
									c.records[p.id],
									{ kind: 'scored', ok: true, thinkMs: 1000, typed: true, at: 0 },
									c.itemIndex
								)
				},
				history: [...c.history, p.id],
				itemIndex: c.itemIndex + 1,
				lastKind: p.kind,
				drillsSinceIntro: p.kind === 'intro' ? 0 : c.drillsSinceIntro + 1
			};
		}
		const introIdx = kinds.map((k, i) => (k === 'intro' ? i : -1)).filter((i) => i >= 0);
		expect(introIdx.length).toBeGreaterThan(2);
		for (let i = 1; i < introIdx.length; i++) {
			expect(introIdx[i] - introIdx[i - 1]).toBeGreaterThan(SCHEDULER.INTRO_GAP);
		}
	});
});

describe('pickNext: manual table selection', () => {
	it('never picks outside the selected tables, and still drips new facts', () => {
		const pool = tableFacts(OP, [7]);
		const picked = simulate(ctxWith({ pool }), 30);
		expect(picked.length).toBeGreaterThan(0);
		for (const id of picked) expect(pool).toContain(id);
	});

	it('returns null for an empty pool', () => {
		expect(pickNext(ctxWith({ pool: [], order: [] }))).toBeNull();
	});
});
