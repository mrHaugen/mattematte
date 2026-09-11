import { describe, expect, it } from 'vitest';

import { allFacts, tableFacts, type FactId } from './facts';
import { applyAttempt, newRecord, type FactRecord } from './mastery';
import {
	familyProgress,
	formatThinkTime,
	gridFor,
	recommendedNextTable,
	statusCounts
} from './progress';

function fresh(op: 'multiplication' | 'big-multiplication' = 'multiplication') {
	const records: Record<FactId, FactRecord> = {};
	for (const f of allFacts(op)) records[f.id] = newRecord(f.id);
	return records;
}

function learned(r: FactRecord, times: number, ms = 1000): FactRecord {
	for (let i = 0; i < times; i++) {
		r = applyAttempt(r, { kind: 'scored', ok: true, thinkMs: ms, typed: true, at: 1 }, i);
	}
	return r;
}

describe('gridFor', () => {
	it('is 10×10 for 1–10 and 9×9 for the big table, and mirrored cells share a record', () => {
		const records = fresh();
		records['m:3x7'] = learned(records['m:3x7'], 3);
		const grid = gridFor('multiplication', records);
		expect(grid).toHaveLength(10);
		expect(grid.every((row) => row.length === 10)).toBe(true);
		expect(grid[2][6]).toMatchObject({ a: 3, b: 7, id: 'm:3x7', status: 'known' });
		expect(grid[6][2]).toMatchObject({ a: 7, b: 3, id: 'm:3x7', status: 'known' });
		expect(grid[6][2].record).toBe(grid[2][6].record);

		const big = gridFor('big-multiplication', fresh('big-multiplication'));
		expect(big).toHaveLength(9);
		expect(big[0][0]).toMatchObject({ a: 11, b: 11 });
	});
});

describe('statusCounts', () => {
	it('sums to 55 canonical facts', () => {
		const records = fresh();
		records['m:2x3'] = learned(records['m:2x3'], 1);
		records['m:2x4'] = learned(records['m:2x4'], 3);
		const counts = statusCounts('multiplication', records);
		expect(counts).toEqual({ new: 53, introducing: 0, learning: 1, known: 1 });
		expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(55);
	});
});

describe('familyProgress', () => {
	it('counts every fact touching the table', () => {
		const records = fresh();
		for (const id of tableFacts('multiplication', [2])) records[id] = learned(records[id], 3);
		const fp = familyProgress('multiplication', records);
		expect(fp).toHaveLength(10);
		expect(fp[1]).toEqual({
			table: 2,
			counts: { new: 0, introducing: 0, learning: 0, known: 10 },
			total: 10
		});
		// 2×7 is known, so the 7-family has one known fact
		expect(fp[6].counts.known).toBe(1);
	});
});

describe('recommendedNextTable', () => {
	it('is 2 for a fresh learner', () => {
		expect(recommendedNextTable('multiplication', fresh())).toBe(2);
	});

	it('moves to 10 once every 2-family fact is started, and skips fully known tables', () => {
		const records = fresh();
		for (const id of tableFacts('multiplication', [2])) records[id] = learned(records[id], 1);
		expect(recommendedNextTable('multiplication', records)).toBe(10);
		for (const id of tableFacts('multiplication', [10])) records[id] = learned(records[id], 3);
		expect(recommendedNextTable('multiplication', records)).toBe(5);
	});

	it('is null when nothing is new', () => {
		const records = fresh();
		for (const id of Object.keys(records)) records[id] = learned(records[id], 1);
		expect(recommendedNextTable('multiplication', records)).toBeNull();
	});

	it('starts the big table at 11', () => {
		expect(recommendedNextTable('big-multiplication', fresh('big-multiplication'))).toBe(11);
	});
});

describe('formatThinkTime', () => {
	it('uses a comma and one decimal', () => {
		expect(formatThinkTime(2437)).toBe('2,4 s');
		expect(formatThinkTime(null)).toBe('–');
	});
});
