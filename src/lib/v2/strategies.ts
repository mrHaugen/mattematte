// Derived-fact strategies in Norwegian (multiplication is written with a middle dot, like the prompts): a hint that never reveals the answer, a fully
// worked line for the intro card and the error model, and a dot-array picture.
// First matching rule wins; the matched factor is the strategy, the other is N.

import type { Fact, FactDisplay } from './facts';

export type StrategyKey =
	| 'x1'
	| 'x2'
	| 'x10'
	| 'x5'
	| 'square'
	| 'x9'
	| 'x3'
	| 'x4'
	| 'x6'
	| 'x7'
	| 'x8'
	| 'division'
	| 'big';

export interface ArraySpec {
	rows: number;
	cols: number;
	/** rows above this line are drawn in one colour, the rest in another (e.g. 5 + 1 for ·6) */
	splitAfterRow?: number;
	/** trailing rows drawn faded: "10 · N minus these" */
	ghostRows?: number;
}

export interface Strategy {
	key: StrategyKey;
	hint: string;
	worked: string;
	array: ArraySpec | null;
}

export type HintStep =
	{ kind: 'text'; text: string; title?: string } | { kind: 'array'; array: ArraySpec };

const RULES: readonly { key: StrategyKey; factor: number }[] = [
	{ key: 'x1', factor: 1 },
	{ key: 'x2', factor: 2 },
	{ key: 'x10', factor: 10 },
	{ key: 'x5', factor: 5 },
	{ key: 'x9', factor: 9 },
	{ key: 'x3', factor: 3 },
	{ key: 'x4', factor: 4 },
	{ key: 'x6', factor: 6 },
	{ key: 'x7', factor: 7 },
	{ key: 'x8', factor: 8 }
];

function smallStrategy(key: StrategyKey, n: number): Strategy {
	switch (key) {
		case 'x1':
			return {
				key,
				hint: `Bare én gruppe med ${n}. Hvor mange er det?`,
				worked: `1 · ${n} er bare ${n}`,
				array: { rows: 1, cols: n }
			};
		case 'x2':
			return {
				key,
				hint: `Dobbelt: ${n} + ${n}`,
				worked: `Dobbelt av ${n}: ${n} + ${n} = ${2 * n}`,
				array: { rows: 2, cols: n, splitAfterRow: 1 }
			};
		case 'x10':
			return {
				key,
				hint: `Sett en 0 bak ${n}`,
				worked: `${n} med en 0 bak: ${10 * n}`,
				array: { rows: 10, cols: n }
			};
		case 'x5':
			return {
				key,
				hint: `Halvparten av 10 · ${n}`,
				worked: `10 · ${n} er ${10 * n}, halvparten er ${5 * n}`,
				array: { rows: 10, cols: n, ghostRows: 5 }
			};
		case 'x9':
			return {
				key,
				hint: `10 · ${n} minus ${n}`,
				worked: `10 · ${n} er ${10 * n}, minus ${n} er ${9 * n}`,
				array: { rows: 10, cols: n, ghostRows: 1 }
			};
		case 'x3':
			return {
				key,
				hint: `2 · ${n} pluss ${n}`,
				worked: `2 · ${n} er ${2 * n}, pluss ${n} er ${3 * n}`,
				array: { rows: 3, cols: n, splitAfterRow: 2 }
			};
		case 'x4':
			return {
				key,
				hint: `Dobbelt av dobbelt: 2 · ${n}, så dobbelt igjen`,
				worked: `2 · ${n} er ${2 * n}, dobbelt igjen er ${4 * n}`,
				array: { rows: 4, cols: n, splitAfterRow: 2 }
			};
		case 'x6':
			return {
				key,
				hint: `5 · ${n} pluss ${n}`,
				worked: `5 · ${n} er ${5 * n}, pluss ${n} er ${6 * n}`,
				array: { rows: 6, cols: n, splitAfterRow: 5 }
			};
		case 'x7':
			return {
				key,
				hint: `5 · ${n} pluss 2 · ${n}`,
				worked: `5 · ${n} er ${5 * n}, pluss 2 · ${n} er ${2 * n}, til sammen ${7 * n}`,
				array: { rows: 7, cols: n, splitAfterRow: 5 }
			};
		case 'x8':
			return {
				key,
				hint: `10 · ${n} minus 2 · ${n}`,
				worked: `10 · ${n} er ${10 * n}, minus 2 · ${n} er ${2 * n}, det gir ${8 * n}`,
				array: { rows: 10, cols: n, ghostRows: 2 }
			};
		default:
			throw new Error(`No small strategy for ${key}`);
	}
}

function multiplicationStrategy(a: number, b: number): Strategy {
	for (const rule of RULES) {
		if (a === rule.factor) return smallStrategy(rule.key, b);
		if (b === rule.factor) return smallStrategy(rule.key, a);
	}
	throw new Error(`No strategy for ${a} · ${b}`);
}

/** Strategy for a fact as displayed. Squares keep a square hint but borrow the worked line. */
export function strategyFor(fact: Fact, display: FactDisplay): Strategy {
	if (fact.op === 'division') return divisionStrategy(display);
	if (fact.op === 'big-multiplication') return bigStrategy(display);

	const base = multiplicationStrategy(fact.a, fact.b);
	// 3·3 … 9·9 (1, 2, 5 and 10 are covered by their own rules first)
	if (
		fact.a === fact.b &&
		base.key !== 'x1' &&
		base.key !== 'x2' &&
		base.key !== 'x5' &&
		base.key !== 'x10'
	) {
		return {
			key: 'square',
			hint: `Kvadrattall: tenk på en rute som er ${fact.a} · ${fact.a}`,
			worked: base.worked,
			array: { rows: fact.a, cols: fact.a }
		};
	}
	return base;
}

function divisionStrategy(display: FactDisplay): Strategy {
	const product = display.left;
	const divisor = display.right;
	const quotient = display.answer;
	return {
		key: 'division',
		hint: `Tenk: ${divisor} · ? = ${product}`,
		worked: `${quotient} · ${divisor} er ${product}, så ${product} : ${divisor} = ${quotient}`,
		array: { rows: quotient, cols: divisor }
	};
}

/**
 * Add-and-tack for 11–19, in the order the child sees the task (17 · 13 → "17 + 3").
 * The last step ends in "?" for the hint and in the product for the worked line.
 */
function bigSteps(left: number, right: number): { title: string; text: string }[] {
	const added = left + (right % 10);
	const tacked = added * 10;
	const lastProduct = (left % 10) * (right % 10);
	return [
		{ title: 'Legg til det siste sifferet', text: `${left} + ${right % 10} = ${added}` },
		{ title: 'Gang med 10', text: `${added} · 10 = ${tacked}` },
		{ title: 'Gang de siste sifrene', text: `${left % 10} · ${right % 10} = ${lastProduct}` },
		{ title: 'Legg sammen', text: `${tacked} + ${lastProduct} = ?` }
	];
}

function bigStrategy(display: FactDisplay): Strategy {
	const steps = bigSteps(display.left, display.right);
	// "13 + 7 = 20, 20 · 10 = 200, 3 · 7 = 21, 200 + 21 = 221"
	const worked = steps.map((step) => step.text.replace('?', String(display.answer))).join(', ');
	return { key: 'big', hint: steps[0].text, worked, array: null };
}

/** The hint ladder for the drill: text first, then the picture; the big table has four text steps. */
export function hintStepsFor(fact: Fact, display: FactDisplay): HintStep[] {
	if (fact.op === 'big-multiplication') {
		return bigSteps(display.left, display.right).map((step) => ({ kind: 'text', ...step }));
	}
	const s = strategyFor(fact, display);
	const steps: HintStep[] = [{ kind: 'text', text: s.hint }];
	if (s.array) steps.push({ kind: 'array', array: s.array });
	return steps;
}
