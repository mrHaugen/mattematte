// The "Add and Tack" steps for A × B where both numbers are between 11 and 19, as the guided
// wizard walks through them: 1) A + last digit of B, 2) × 10, 3) multiply the last digits,
// 4) add them together. Each step carries three answer alternatives.

import { shuffle, type Rng } from './rng';

// A colored piece of a guided-step prompt: 'a' and 'b' match the highlighted
// digits of the two numbers in the task, 'result' matches an earlier step's answer
export type PromptPart = { text: string; color?: 'a' | 'b' | 'result' };

export interface GuidedStep {
	title: string;
	prompt: string;
	parts: PromptPart[];
	highlightA: 'full' | 'last' | 'none';
	highlightB: 'last' | 'none';
	answer: number;
	alternatives: number[];
}

export function generateGuidedSteps(A: number, B: number, rng: Rng): GuidedStep[] {
	const lastDigitA = A % 10;
	const lastDigitB = B % 10;
	const added = A + lastDigitB;
	const tacked = added * 10;
	const lastDigitProduct = lastDigitA * lastDigitB;
	const sum = tacked + lastDigitProduct;

	const direction = rng() < 0.5 ? 1 : -1;
	const productDirection = lastDigitProduct <= 2 ? 1 : direction;

	return [
		{
			title: 'Legg til det siste sifferet',
			prompt: `${A} + ${lastDigitB}`,
			parts: [{ text: `${A}`, color: 'a' }, { text: ' + ' }, { text: `${lastDigitB}`, color: 'b' }],
			highlightA: 'full',
			highlightB: 'last',
			answer: added,
			alternatives: shuffle([added, added + direction, added + 2 * direction], rng)
		},
		{
			title: 'Gang med 10',
			prompt: `${added} × 10`,
			parts: [{ text: `${added}`, color: 'result' }, { text: ' × 10' }],
			highlightA: 'none',
			highlightB: 'none',
			answer: tacked,
			alternatives: shuffle([tacked, added * 100, added + 10], rng)
		},
		{
			title: 'Gang de siste sifrene',
			prompt: `${lastDigitA} × ${lastDigitB}`,
			parts: [
				{ text: `${lastDigitA}`, color: 'a' },
				{ text: ' × ' },
				{ text: `${lastDigitB}`, color: 'b' }
			],
			highlightA: 'last',
			highlightB: 'last',
			answer: lastDigitProduct,
			alternatives: shuffle(
				[
					lastDigitProduct,
					lastDigitProduct + productDirection,
					lastDigitProduct + 2 * productDirection
				],
				rng
			)
		},
		{
			title: 'Legg sammen',
			prompt: `${tacked} + ${lastDigitProduct}`,
			parts: [
				{ text: `${tacked}`, color: 'result' },
				{ text: ' + ' },
				{ text: `${lastDigitProduct}`, color: 'result' }
			],
			highlightA: 'none',
			highlightB: 'none',
			answer: sum,
			alternatives: shuffle([sum, sum + 10, sum - 10], rng)
		}
	];
}
