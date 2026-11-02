import { describe, expect, it } from 'vitest';

import {
	allFacts,
	displayFor,
	factId,
	familyOf,
	isOperation,
	parseFactId,
	pathOrder,
	tableFacts
} from './facts';
import { seededRng } from './rng';

describe('factId', () => {
	it('is canonical: 7×3 and 3×7 share an id', () => {
		expect(factId('multiplication', 7, 3)).toBe(factId('multiplication', 3, 7));
		expect(factId('multiplication', 3, 7)).toBe('m:3x7');
		expect(factId('division', 3, 7)).toBe('d:3x7');
		expect(factId('big-multiplication', 17, 13)).toBe('b:13x17');
	});

	it('round-trips through parseFactId', () => {
		const f = parseFactId('d:4x9');
		expect(f).toMatchObject({ op: 'division', a: 4, b: 9, product: 36, id: 'd:4x9' });
		expect(() => parseFactId('x:1x2')).toThrow();
	});
});

describe('allFacts', () => {
	it('has 55 unique canonical facts for 1–10 and 45 for 11–19', () => {
		for (const op of ['multiplication', 'division'] as const) {
			const facts = allFacts(op);
			expect(facts).toHaveLength(55);
			expect(new Set(facts.map((f) => f.id)).size).toBe(55);
			expect(facts.every((f) => f.a <= f.b && f.a >= 1 && f.b <= 10)).toBe(true);
		}
		const big = allFacts('big-multiplication');
		expect(big).toHaveLength(45);
		expect(big.every((f) => f.a >= 11 && f.b <= 19)).toBe(true);
	});
});

describe('tableFacts', () => {
	it('includes facts where either factor matches', () => {
		const ids = tableFacts('multiplication', [3]);
		expect(ids).toContain('m:3x7');
		expect(ids).toContain('m:1x3');
		expect(ids).toContain('m:3x3');
		expect(ids).toHaveLength(10);
	});

	it('makes table 10 selectable', () => {
		expect(tableFacts('multiplication', [10])).toHaveLength(10);
	});

	it('never includes facts outside the selection', () => {
		const ids = tableFacts('division', [4, 6]);
		for (const id of ids) {
			const f = parseFactId(id);
			expect(f.a === 4 || f.b === 4 || f.a === 6 || f.b === 6).toBe(true);
		}
	});
});

describe('pathOrder', () => {
	it('starts with the 2-family and contains every fact exactly once', () => {
		const order = pathOrder('multiplication');
		expect(order).toHaveLength(55);
		expect(new Set(order).size).toBe(55);
		expect(order.slice(0, 10).every((id) => familyOf(parseFactId(id)).includes(2))).toBe(true);
		expect(order[0]).toBe('m:1x2');
	});

	it('puts the remaining squares before the 3-family', () => {
		const order = pathOrder('multiplication');
		const idx = (id: string) => order.indexOf(id);
		for (const n of [3, 4, 6, 7, 8, 9]) {
			expect(idx(`m:${n}x${n}`)).toBeGreaterThan(-1);
		}
		// the first 3-family fact that was not already covered by the 2/10/5/1 families
		const early = [1, 2, 5, 10];
		const firstNonSquare3 = order.findIndex((id) => {
			const f = parseFactId(id);
			return (
				f.a !== f.b && (f.a === 3 || f.b === 3) && !early.includes(f.a) && !early.includes(f.b)
			);
		});
		expect(firstNonSquare3).toBeGreaterThan(-1);
		expect(idx('m:9x9')).toBeLessThan(firstNonSquare3);
	});

	it('big table has 45 facts and starts with 11', () => {
		const order = pathOrder('big-multiplication');
		expect(order).toHaveLength(45);
		expect(new Set(order).size).toBe(45);
		expect(order[0]).toBe('b:11x11');
		expect(parseFactId(order[8])).toMatchObject({ a: 11, b: 19 });
	});
});

describe('displayFor', () => {
	it('shows both orientations of a multiplication fact', () => {
		const rng = seededRng(5);
		const fact = parseFactId('m:6x8');
		const seen = new Set<string>();
		for (let i = 0; i < 50; i++) seen.add(displayFor(fact, rng).text);
		expect(seen).toEqual(new Set(['6 × 8', '8 × 6']));
	});

	it('shows division as product : factor = other factor, both ways', () => {
		const rng = seededRng(9);
		const fact = parseFactId('d:3x7');
		const seen = new Set<string>();
		for (let i = 0; i < 50; i++) {
			const d = displayFor(fact, rng);
			expect(d.symbol).toBe(':');
			expect(d.left).toBe(21);
			expect(d.right * d.answer).toBe(21);
			seen.add(d.text);
		}
		expect(seen).toEqual(new Set(['21 : 7', '21 : 3']));
	});

	it('squares have a single form', () => {
		const d = displayFor(parseFactId('m:7x7'), seededRng(1));
		expect(d.text).toBe('7 × 7');
		expect(d.answer).toBe(49);
	});
});

describe('isOperation', () => {
	it('accepts the three slugs only', () => {
		expect(isOperation('multiplication')).toBe(true);
		expect(isOperation('big-multiplication')).toBe(true);
		expect(isOperation('v2')).toBe(false);
		expect(isOperation(undefined)).toBe(false);
	});
});
