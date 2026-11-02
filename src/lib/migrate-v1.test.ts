import { describe, expect, it } from 'vitest';

import { migrateV1, translateV1, translateV1Tables, V1 } from './migrate-v1';
import { loadSettings } from './settings';
import { loadOperationState, memoryStorage } from './storage';

const q = (A: number, B: number, answer: number, correct = 0, incorrect = 0, thinkTime = 3500) => ({
	table: A,
	A,
	B,
	answer,
	thinkTime,
	correct,
	incorrect
});

describe('translateV1', () => {
	it('skips facts v1 never asked and ignores garbage', () => {
		const records = translateV1('multiplication', [q(2, 3, 6), { nope: true }, null, 'x'], 10);
		expect(records).toEqual({});
		expect(translateV1('multiplication', 'not an array', 10)).toEqual({});
	});

	it('merges both directions into the canonical fact and keeps the counters', () => {
		const records = translateV1(
			'multiplication',
			[q(3, 7, 21, 2, 1, 2000), q(7, 3, 21, 1, 0, 4000)],
			10
		);
		expect(Object.keys(records)).toEqual(['m:3x7']);
		const r = records['m:3x7'];
		expect(r.status).toBe('learning');
		expect(r.attempts).toBe(4);
		expect(r.errors).toBe(1);
		expect(r.avgThinkMs).toBe(3000);
		expect(r.recent).toEqual([]);
		expect(r.introducedAt).toBe(10);
	});

	it('marks a fact known only with enough fast, mostly correct answers', () => {
		const fast = translateV1('multiplication', [q(2, 5, 10, V1.KNOWN_MIN_CORRECT, 1, 1500)], 10);
		expect(fast['m:2x5'].status).toBe('known');
		expect(fast['m:2x5'].recent).toHaveLength(3);
		expect(fast['m:2x5'].recent.every((x) => x.ok && x.ms === 1500 && !x.typed)).toBe(true);

		const few = translateV1('multiplication', [q(2, 5, 10, V1.KNOWN_MIN_CORRECT - 1, 0, 1500)], 10);
		expect(few['m:2x5'].status).toBe('learning');

		const slow = translateV1('multiplication', [q(2, 5, 10, 10, 0, 3200)], 10);
		expect(slow['m:2x5'].status).toBe('learning');

		const sloppy = translateV1('multiplication', [q(2, 5, 10, 8, 3, 1500)], 10);
		expect(sloppy['m:2x5'].status).toBe('learning');
	});

	it('a fact answered wrong but never right has no think time', () => {
		const r = translateV1('multiplication', [q(6, 8, 48, 0, 2)], 10)['m:6x8'];
		expect(r.status).toBe('learning');
		expect(r.avgThinkMs).toBeNull();
	});

	it('reads division as product : divisor = quotient and merges 21:3 with 21:7', () => {
		const records = translateV1(
			'division',
			[q(21, 3, 7, 3, 0, 2000), q(21, 7, 3, 3, 0, 2000), q(21, 4, 5, 9, 0, 1000)],
			10
		);
		expect(Object.keys(records)).toEqual(['d:3x7']);
		expect(records['d:3x7'].attempts).toBe(6);
		expect(records['d:3x7'].status).toBe('known');
	});

	it('drops facts outside the operation', () => {
		expect(translateV1('big-multiplication', [q(3, 7, 21, 5, 0, 1000)], 10)).toEqual({});
		expect(
			Object.keys(translateV1('big-multiplication', [q(13, 17, 221, 5, 0, 1000)], 10))
		).toEqual(['b:13x17']);
	});
});

describe('translateV1Tables', () => {
	it('parses the comma list within the factor range', () => {
		expect(translateV1Tables('multiplication', '7,2,2,abc,99,10')).toEqual([2, 7, 10]);
		expect(translateV1Tables('big-multiplication', '12,7')).toEqual([12]);
		expect(translateV1Tables('multiplication', null)).toEqual([]);
	});
});

describe('migrateV1', () => {
	const stored = () => ({
		multiplicationTable: JSON.stringify([q(2, 5, 10, 6, 0, 1200), q(6, 8, 48, 1, 2, 5000)]),
		divisionTable: 'not json',
		selectedMultiplicationTables: '2,5',
		selectedBigMultiplicationTables: '',
		unrelated: 'x'
	});

	it('writes the translated facts into the profile, the tables into its settings, and removes the v1 keys', () => {
		const s = memoryStorage(stored());
		const result = migrateV1(s, 'p1', 10);
		expect(result.migrated).toEqual({ multiplication: 2 });
		expect(result.removed.sort()).toEqual(
			[
				'divisionTable',
				'multiplicationTable',
				'selectedBigMultiplicationTables',
				'selectedMultiplicationTables'
			].sort()
		);
		const state = loadOperationState(s, 'p1', 'multiplication');
		expect(state.records['m:2x5'].status).toBe('known');
		expect(state.records['m:6x8'].status).toBe('learning');
		expect(state.records['m:3x4'].status).toBe('new');
		expect(Object.keys(state.records)).toHaveLength(55);
		expect(loadSettings(s, 'p1').lastTables).toEqual({ multiplication: [2, 5] });
		expect(s.keys().sort()).toEqual(
			['mm:v2:1:p1:multiplication', 'mm:v2:1:p1:settings', 'unrelated'].sort()
		);
		// idempotent
		expect(migrateV1(s, 'p1', 20)).toEqual({ migrated: {}, removed: [] });
	});

	it('never overwrites an operation the profile has practised', () => {
		const s = memoryStorage(stored());
		const state = loadOperationState(s, 'p1', 'multiplication');
		state.records['m:1x2'] = { ...state.records['m:1x2'], attempts: 1, status: 'learning' };
		s.set('mm:v2:1:p1:multiplication', JSON.stringify(state));
		const result = migrateV1(s, 'p1', 10);
		expect(result.migrated).toEqual({});
		expect(loadOperationState(s, 'p1', 'multiplication').records['m:2x5'].status).toBe('new');
		expect(s.get('multiplicationTable')).toBeNull();
	});
});
