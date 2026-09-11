import { describe, expect, it } from 'vitest';

import { allFacts, displayFor, parseFactId } from './facts';
import { seededRng } from './rng';
import { hintStepsFor, strategyFor, type ArraySpec } from './strategies';

const rng = seededRng(3);
const numbers = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const key = (id: string) => strategyFor(parseFactId(id), displayFor(parseFactId(id), rng)).key;

describe('rule precedence', () => {
	it('picks the expected strategy for representative facts', () => {
		expect(key('m:1x7')).toBe('x1');
		expect(key('m:2x3')).toBe('x2');
		expect(key('m:3x10')).toBe('x10');
		expect(key('m:5x9')).toBe('x5');
		expect(key('m:2x9')).toBe('x2');
		expect(key('m:3x9')).toBe('x9');
		expect(key('m:3x4')).toBe('x3');
		expect(key('m:4x7')).toBe('x4');
		expect(key('m:6x8')).toBe('x6');
		expect(key('m:7x8')).toBe('x7');
		expect(key('m:8x8')).toBe('square');
		expect(key('m:7x7')).toBe('square');
		expect(key('m:2x2')).toBe('x2');
		expect(key('m:5x5')).toBe('x5');
		expect(key('m:10x10')).toBe('x10');
		expect(key('m:1x1')).toBe('x1');
	});

	it('has a strategy for every fact of every operation', () => {
		for (const op of ['multiplication', 'division', 'big-multiplication'] as const) {
			for (const fact of allFacts(op)) {
				const s = strategyFor(fact, displayFor(fact, rng));
				expect(s.hint.length).toBeGreaterThan(0);
				expect(s.worked.length).toBeGreaterThan(0);
			}
		}
	});
});

describe('hints and worked lines', () => {
	it('the hint never reveals the product (except ×1, where the product is a factor)', () => {
		for (const fact of allFacts('multiplication')) {
			const s = strategyFor(fact, displayFor(fact, rng));
			if (s.key === 'x1') continue;
			expect(numbers(s.hint), `${fact.id}: ${s.hint}`).not.toContain(fact.product);
		}
	});

	it('the worked line ends with the product', () => {
		for (const fact of allFacts('multiplication')) {
			const s = strategyFor(fact, displayFor(fact, rng));
			expect(numbers(s.worked).at(-1), `${fact.id}: ${s.worked}`).toBe(fact.product);
		}
	});

	it('the derivation is a title in words and one calculation per line', () => {
		for (const op of ['multiplication', 'division', 'big-multiplication'] as const) {
			for (const fact of allFacts(op)) {
				const d = displayFor(fact, rng);
				const s = strategyFor(fact, d);
				expect(s.title, fact.id).not.toContain('=');
				expect(s.steps.length, fact.id).toBeGreaterThan(0);
				for (const step of s.steps) {
					expect(step.split('=').length, `${fact.id}: ${step}`).toBe(2);
				}
				expect(numbers(s.steps.at(-1) ?? '').at(-1), fact.id).toBe(d.answer);
				expect(s.worked).toBe(`${s.title}: ${s.steps.join(', ')}`);
			}
		}
		const two = strategyFor(parseFactId('m:2x8'), {
			left: 8,
			right: 2,
			symbol: '×',
			answer: 16,
			text: '8 × 2'
		});
		expect(two.title).toBe('Dobbelt');
		expect(two.steps).toEqual(['8 + 8 = 16']);
	});

	it('the array shows exactly the product once ghost rows are removed', () => {
		for (const fact of allFacts('multiplication')) {
			const s = strategyFor(fact, displayFor(fact, rng));
			const a = s.array as ArraySpec;
			expect(a).not.toBeNull();
			expect((a.rows - (a.ghostRows ?? 0)) * a.cols, fact.id).toBe(fact.product);
			if (a.splitAfterRow !== undefined) {
				expect(a.splitAfterRow).toBeGreaterThan(0);
				expect(a.splitAfterRow).toBeLessThan(a.rows);
			}
		}
	});

	it('division points at the multiplication fact', () => {
		const fact = parseFactId('d:3x7');
		for (let i = 0; i < 10; i++) {
			const d = displayFor(fact, rng);
			const s = strategyFor(fact, d);
			expect(s.key).toBe('division');
			expect(s.hint).toContain(`${d.right} · ? = 21`);
			expect(numbers(s.hint)).not.toContain(d.answer);
			expect(s.worked.endsWith(`= ${d.answer}`)).toBe(true);
			expect(s.array).toEqual({ rows: d.answer, cols: d.right });
		}
	});

	it('big table worked line walks through add-and-tack and ends with the product', () => {
		const fact = parseFactId('b:13x17');
		const s = strategyFor(fact, { left: 13, right: 17, symbol: '×', answer: 221, text: '13 × 17' });
		expect(s.worked).toBe('Steg for steg: 13 + 7 = 20, 20 · 10 = 200, 3 · 7 = 21, 200 + 21 = 221');
		expect(s.steps).toEqual(['13 + 7 = 20', '20 · 10 = 200', '3 · 7 = 21', '200 + 21 = 221']);
		for (const f of allFacts('big-multiplication')) {
			const w = strategyFor(f, displayFor(f, rng)).worked;
			expect(numbers(w).at(-1), f.id).toBe(f.product);
		}
	});

	it('big table hints follow the order the child sees, and every step has a title', () => {
		const fact = parseFactId('b:13x17');
		const swapped = { left: 17, right: 13, symbol: '×' as const, answer: 221, text: '17 × 13' };
		const steps = hintStepsFor(fact, swapped);
		expect(steps.map((s) => (s.kind === 'text' ? s.text : ''))).toEqual([
			'17 + 3 = 20',
			'20 · 10 = 200',
			'7 · 3 = 21',
			'200 + 21 = ?'
		]);
		expect(steps.map((s) => (s.kind === 'text' ? s.title : ''))).toEqual([
			'Legg til det siste sifferet',
			'Gang med 10',
			'Gang de siste sifrene',
			'Legg sammen'
		]);
		for (const f of allFacts('big-multiplication')) {
			for (const d of [displayFor(f, rng), displayFor(f, rng)]) {
				const s = hintStepsFor(f, d);
				const last = s.at(-1);
				expect(last?.kind === 'text' && last.text.endsWith('= ?'), f.id).toBe(true);
				// the four steps really add up to the product
				const nums = s.map((x) => (x.kind === 'text' ? numbers(x.text) : []));
				expect(nums[3][0] + nums[3][1], f.id).toBe(f.product);
			}
		}
	});

	it('big table uses the four add-and-tack lines and no picture', () => {
		const fact = parseFactId('b:13x17');
		const d = displayFor(fact, rng);
		expect(strategyFor(fact, d).array).toBeNull();
		const steps = hintStepsFor(fact, d);
		expect(steps).toHaveLength(4);
		expect(steps.every((s) => s.kind === 'text')).toBe(true);
		const last = steps.at(-1);
		expect(last?.kind === 'text' && last.text.endsWith('= ?')).toBe(true);
	});

	it('small facts get the strategy, its calculations with the answer hidden, then the picture', () => {
		const fact = parseFactId('m:5x6');
		const d = { left: 6, right: 5, symbol: '×' as const, answer: 30, text: '6 × 5' };
		const steps = hintStepsFor(fact, d);
		expect(steps.map((s) => (s.kind === 'text' ? s.text : s.kind))).toEqual([
			'Halvparten av 10 · 6',
			'10 · 6 = 60',
			'60 : 2 = ?',
			'array'
		]);
		// no numbering: only the big table titles its steps
		expect(steps.every((s) => s.kind !== 'text' || s.title === undefined)).toBe(true);
	});

	it('the calculations in the ladder never contain the answer (except ×1, where it is a factor)', () => {
		for (const fact of allFacts('multiplication')) {
			for (const d of [displayFor(fact, rng), displayFor(fact, rng)]) {
				const steps = hintStepsFor(fact, d);
				const x1 = strategyFor(fact, d).key === 'x1';
				const texts = steps.flatMap((s) => (s.kind === 'text' ? [s.text] : []));
				expect(texts.length, fact.id).toBe(1 + strategyFor(fact, d).steps.length);
				expect(texts.at(-1), fact.id).toMatch(/= \?$/);
				if (x1) continue;
				for (const text of texts) expect(numbers(text), text).not.toContain(fact.product);
			}
		}
	});

	it('division keeps to the hint and the picture, since its lines contain the quotient', () => {
		const fact = parseFactId('d:4x7');
		const steps = hintStepsFor(fact, displayFor(fact, rng));
		expect(steps.map((s) => s.kind)).toEqual(['text', 'array']);
	});
});

describe('glyphs', () => {
	it('never shows × to the child; multiplication is a middle dot like the prompts', () => {
		for (const op of ['multiplication', 'division', 'big-multiplication'] as const) {
			for (const fact of allFacts(op)) {
				const d = displayFor(fact, rng);
				const s = strategyFor(fact, d);
				expect(s.hint + s.title + s.steps.join() + s.worked).not.toContain('×');
				for (const step of hintStepsFor(fact, d)) {
					if (step.kind === 'text') expect(step.text).not.toContain('×');
				}
			}
		}
	});
});
