import { describe, expect, it } from 'vitest';

import {
	applyAttempt,
	isNearlyKnown,
	markHintUsed,
	markIntroduced,
	MASTERY,
	newRecord,
	type Attempt,
	type FactRecord
} from './mastery';

const scored = (ok: boolean, thinkMs = 1500, at = 1): Attempt => ({
	kind: 'scored',
	ok,
	thinkMs,
	typed: true,
	at
});

function afterAttempts(r: FactRecord, attempts: Attempt[]): FactRecord {
	return attempts.reduce((acc, a, i) => applyAttempt(acc, a, i), r);
}

describe('promotion', () => {
	it('introducing → learning on the first scored correct answer', () => {
		const r = markIntroduced(newRecord('m:2x3'), 0, 1);
		expect(r.status).toBe('introducing');
		expect(applyAttempt(r, scored(true), 1).status).toBe('learning');
	});

	it('learning → known after 3 fast correct answers', () => {
		const r = afterAttempts(newRecord('m:2x3'), [scored(true), scored(true), scored(true)]);
		expect(r.status).toBe('known');
		expect(r.recent).toHaveLength(3);
	});

	it('is not promoted while the average think time is too slow', () => {
		const slow = MASTERY.KNOWN_MAX_THINK_MS + 500;
		const r = afterAttempts(newRecord('m:2x3'), [
			scored(true, slow),
			scored(true, slow),
			scored(true, slow)
		]);
		expect(r.status).toBe('learning');
	});

	it('needs the streak to be the last 3, not any 3', () => {
		const r = afterAttempts(newRecord('m:2x3'), [
			scored(true),
			scored(true),
			scored(false),
			scored(true)
		]);
		expect(r.status).toBe('learning');
		expect(applyAttempt(applyAttempt(r, scored(true), 4), scored(true), 5).status).toBe('known');
	});
});

describe('demotion and errors', () => {
	it('known → learning on an error, never below learning', () => {
		const known = afterAttempts(newRecord('m:2x3'), [scored(true), scored(true), scored(true)]);
		const demoted = applyAttempt(known, scored(false), 3);
		expect(demoted.status).toBe('learning');
		expect(demoted.errors).toBe(1);
		expect(applyAttempt(demoted, scored(false), 4).status).toBe('learning');
	});

	it('a hinted wrong answer counts as an error', () => {
		const r = applyAttempt(newRecord('m:2x3'), { ...scored(false), kind: 'hinted' }, 0);
		expect(r.errors).toBe(1);
		expect(r.recent).toEqual([expect.objectContaining({ ok: false })]);
	});
});

describe('attempts that are not evidence', () => {
	it('a hinted correct answer never promotes and is not pushed to recent', () => {
		const r = markIntroduced(newRecord('m:2x3'), 0, 1);
		const hinted = { ...scored(true), kind: 'hinted' as const };
		const after = afterAttempts(r, [hinted, hinted, hinted]);
		expect(after.status).toBe('introducing');
		expect(after.recent).toHaveLength(0);
		expect(after.avgThinkMs).toBeNull();
		expect(after.attempts).toBe(3);
	});

	it('a copy changes only lastAskedIndex and updatedAt', () => {
		const r = afterAttempts(newRecord('m:2x3'), [scored(true)]);
		const copy = applyAttempt(r, { ...scored(true), kind: 'copy', at: 99 }, 7);
		expect(copy).toEqual({ ...r, lastAskedIndex: 7, updatedAt: 99 });
	});
});

describe('think time', () => {
	it('uses an exponential moving average over scored correct answers', () => {
		const r1 = applyAttempt(newRecord('m:2x3'), scored(true, 2000), 0);
		expect(r1.avgThinkMs).toBe(2000);
		const r2 = applyAttempt(r1, scored(true, 1000), 1);
		expect(r2.avgThinkMs).toBeCloseTo(MASTERY.EMA_ALPHA * 1000 + (1 - MASTERY.EMA_ALPHA) * 2000);
		const r3 = applyAttempt(r2, scored(false, 5000), 2);
		expect(r3.avgThinkMs).toBe(r2.avgThinkMs);
	});

	it('caps recent at the window size', () => {
		const r = afterAttempts(
			newRecord('m:2x3'),
			Array.from({ length: 9 }, () => scored(true))
		);
		expect(r.recent).toHaveLength(MASTERY.RECENT_WINDOW);
	});
});

describe('helpers', () => {
	it('isNearlyKnown is true for a learning fact with 2 recent correct answers', () => {
		const slow = MASTERY.KNOWN_MAX_THINK_MS + 500;
		const r = afterAttempts(newRecord('m:2x3'), [scored(true, slow), scored(true, slow)]);
		expect(r.status).toBe('learning');
		expect(isNearlyKnown(r)).toBe(true);
		expect(isNearlyKnown(applyAttempt(r, scored(false), 2))).toBe(false);
	});

	it('markHintUsed increments hints', () => {
		expect(markHintUsed(newRecord('m:2x3'), 1).hints).toBe(1);
	});
});
