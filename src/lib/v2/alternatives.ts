// Distractors for the three-button answer mode.

import type { Fact, FactDisplay } from './facts';
import { shuffle, type Rng } from './rng';

/** Three unique alternatives (including the answer), all >= 1, shuffled. */
export function alternativesFor(fact: Fact, display: FactDisplay, rng: Rng): number[] {
	const answer = display.answer;
	let candidates: number[];

	if (fact.op === 'big-multiplication') {
		// Every alternative must end in the same digit as the answer — otherwise
		// multiplying the last digits of the task gives the answer away
		const offsets = shuffle([-20, -10, 10, 20], rng).slice(0, 2);
		candidates = [answer, answer + offsets[0], answer + offsets[1]];
	} else {
		const dir = rng() < 0.5 ? 1 : -1;
		candidates = neighbours(fact, display, dir);
		if (!valid(candidates)) candidates = neighbours(fact, display, -dir);
	}

	if (!valid(candidates)) {
		throw new Error(`alternativesFor: could not build alternatives for ${fact.id}`);
	}
	return shuffle(candidates, rng);
}

function neighbours(fact: Fact, display: FactDisplay, dir: number): number[] {
	if (fact.op === 'division') {
		return [display.answer, display.answer + dir, display.answer + 2 * dir];
	}
	// multiplication: neighbour products of the displayed right operand
	return [
		display.answer,
		display.left * (display.right + dir),
		display.left * (display.right + 2 * dir)
	];
}

function valid(values: number[]): boolean {
	return values.every((v) => v >= 1) && new Set(values).size === values.length;
}
