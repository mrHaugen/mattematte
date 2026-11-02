import { describe, expect, it } from 'vitest';

import { generateGuidedSteps } from './big-steps';
import { seededRng } from './rng';

const rng = seededRng(7);

describe('generateGuidedSteps', () => {
	it('produces the Add and Tack steps for 13 × 12', () => {
		const steps = generateGuidedSteps(13, 12, rng);
		expect(steps.map((step) => step.answer)).toEqual([15, 150, 6, 156]);
		expect(steps.map((step) => step.prompt)).toEqual(['13 + 2', '15 × 10', '3 × 2', '150 + 6']);
	});

	it('handles carrying, e.g. 17 × 18', () => {
		const steps = generateGuidedSteps(17, 18, rng);
		expect(steps.map((step) => step.answer)).toEqual([25, 250, 56, 306]);
	});

	it('has colored prompt parts that join back to the prompt text', () => {
		for (const step of generateGuidedSteps(14, 16, rng)) {
			expect(step.parts.map((part) => part.text).join('')).toBe(step.prompt);
		}
	});

	it('gives three unique alternatives including the answer for every step', () => {
		for (let a = 11; a <= 19; a++) {
			for (let b = 11; b <= 19; b++) {
				for (const step of generateGuidedSteps(a, b, rng)) {
					expect(step.alternatives).toHaveLength(3);
					expect(step.alternatives).toContain(step.answer);
					expect(new Set(step.alternatives).size).toBe(3);
				}
			}
		}
	});
});
