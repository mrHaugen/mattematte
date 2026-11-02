import { describe, expect, it } from 'vitest';

import { pickWeighted, randInt, seededRng, shuffle } from './rng';

describe('seededRng', () => {
	it('is deterministic and in [0, 1)', () => {
		const a = seededRng(42);
		const b = seededRng(42);
		for (let i = 0; i < 100; i++) {
			const x = a();
			expect(x).toBe(b());
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x).toBeLessThan(1);
		}
	});
});

describe('randInt', () => {
	it('covers both ends inclusively', () => {
		const rng = seededRng(1);
		const seen = new Set<number>();
		for (let i = 0; i < 500; i++) seen.add(randInt(2, 4, rng));
		expect([...seen].sort()).toEqual([2, 3, 4]);
	});
});

describe('shuffle', () => {
	it('returns a permutation without mutating the input', () => {
		const input = [1, 2, 3, 4, 5];
		const out = shuffle(input, seededRng(7));
		expect(input).toEqual([1, 2, 3, 4, 5]);
		expect([...out].sort()).toEqual(input);
	});
});

describe('pickWeighted', () => {
	it('favours heavier items', () => {
		const rng = seededRng(3);
		let heavy = 0;
		for (let i = 0; i < 1000; i++) {
			if (pickWeighted(['light', 'heavy'], [1, 9], rng) === 'heavy') heavy++;
		}
		expect(heavy).toBeGreaterThan(800);
	});
});
