import { describe, expect, it } from 'vitest';

import { alternativesFor } from './alternatives';
import { allFacts, displayFor } from './facts';
import { seededRng } from './rng';

describe('alternativesFor', () => {
	it('always gives 3 unique alternatives >= 1 that include the answer, for every fact', () => {
		const rng = seededRng(11);
		for (const op of ['multiplication', 'division'] as const) {
			for (const fact of allFacts(op)) {
				for (let i = 0; i < 6; i++) {
					const display = displayFor(fact, rng);
					const alts = alternativesFor(fact, display, rng);
					expect(alts).toHaveLength(3);
					expect(new Set(alts).size).toBe(3);
					expect(alts).toContain(display.answer);
					expect(alts.every((v) => v >= 1)).toBe(true);
				}
			}
		}
	});

	it('handles the ×1 and ÷ edge cases that produced 0 and negatives in v1', () => {
		const rng = seededRng(2);
		const one = allFacts('multiplication').find((f) => f.id === 'm:1x3')!;
		for (let i = 0; i < 20; i++) {
			const d = displayFor(one, rng);
			expect(alternativesFor(one, d, rng).every((v) => v >= 1)).toBe(true);
		}
		const div = allFacts('division').find((f) => f.id === 'd:1x1')!;
		expect(alternativesFor(div, displayFor(div, rng), rng).sort()).toEqual([1, 2, 3]);
	});

	it('big table: every alternative ends in the same digit as the answer', () => {
		const rng = seededRng(4);
		for (const fact of allFacts('big-multiplication')) {
			const d = displayFor(fact, rng);
			const alts = alternativesFor(fact, d, rng);
			expect(alts).toHaveLength(3);
			expect(new Set(alts).size).toBe(3);
			expect(alts).toContain(d.answer);
			for (const v of alts) expect(v % 10).toBe(d.answer % 10);
		}
	});
});
