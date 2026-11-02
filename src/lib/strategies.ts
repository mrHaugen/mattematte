// Derived-fact strategies in Norwegian (multiplication is written with a middle dot, like the
// prompts): a hint that never reveals the answer, a worked derivation for the intro card and the
// error model (a title in words, then one calculation per line, so digits never crowd each
// other), and a dot-array picture. First matching rule wins; the matched factor is the strategy,
// the other is N.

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
	/** the derivation in words: "Dobbelt", "5 · 8 pluss 8" */
	title: string;
	/** one calculation per line, digits and signs only: "5 · 8 = 40", "40 + 8 = 48" */
	steps: string[];
	/** title and steps as one sentence, for screen readers and tests */
	worked: string;
	array: ArraySpec | null;
}

function derivation(title: string, steps: string[]): Pick<Strategy, 'title' | 'steps' | 'worked'> {
	return { title, steps, worked: `${title}: ${steps.join(', ')}` };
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
				...derivation('Bare én gruppe', [`1 · ${n} = ${n}`]),
				array: { rows: 1, cols: n }
			};
		case 'x2':
			return {
				key,
				hint: `Dobbelt: ${n} + ${n}`,
				...derivation('Dobbelt', [`${n} + ${n} = ${2 * n}`]),
				array: { rows: 2, cols: n, splitAfterRow: 1 }
			};
		case 'x10':
			return {
				key,
				hint: `Sett en 0 bak ${n}`,
				...derivation(`Sett en 0 bak ${n}`, [`${n} · 10 = ${10 * n}`]),
				array: { rows: 10, cols: n }
			};
		case 'x5':
			return {
				key,
				hint: `Halvparten av 10 · ${n}`,
				...derivation(`Halvparten av 10 · ${n}`, [
					`10 · ${n} = ${10 * n}`,
					`${10 * n} : 2 = ${5 * n}`
				]),
				array: { rows: 10, cols: n, ghostRows: 5 }
			};
		case 'x9':
			return {
				key,
				hint: `10 · ${n} minus ${n}`,
				...derivation(`10 · ${n} minus ${n}`, [
					`10 · ${n} = ${10 * n}`,
					`${10 * n} − ${n} = ${9 * n}`
				]),
				array: { rows: 10, cols: n, ghostRows: 1 }
			};
		case 'x3':
			return {
				key,
				hint: `2 · ${n} pluss ${n}`,
				...derivation(`2 · ${n} pluss ${n}`, [`2 · ${n} = ${2 * n}`, `${2 * n} + ${n} = ${3 * n}`]),
				array: { rows: 3, cols: n, splitAfterRow: 2 }
			};
		case 'x4':
			return {
				key,
				hint: `Dobbelt av dobbelt: 2 · ${n}, så dobbelt igjen`,
				...derivation('Dobbelt av dobbelt', [
					`2 · ${n} = ${2 * n}`,
					`${2 * n} + ${2 * n} = ${4 * n}`
				]),
				array: { rows: 4, cols: n, splitAfterRow: 2 }
			};
		case 'x6':
			return {
				key,
				hint: `5 · ${n} pluss ${n}`,
				...derivation(`5 · ${n} pluss ${n}`, [`5 · ${n} = ${5 * n}`, `${5 * n} + ${n} = ${6 * n}`]),
				array: { rows: 6, cols: n, splitAfterRow: 5 }
			};
		case 'x7':
			return {
				key,
				hint: `5 · ${n} pluss 2 · ${n}`,
				...derivation(`5 · ${n} pluss 2 · ${n}`, [
					`5 · ${n} = ${5 * n}`,
					`2 · ${n} = ${2 * n}`,
					`${5 * n} + ${2 * n} = ${7 * n}`
				]),
				array: { rows: 7, cols: n, splitAfterRow: 5 }
			};
		case 'x8':
			return {
				key,
				hint: `10 · ${n} minus 2 · ${n}`,
				...derivation(`10 · ${n} minus 2 · ${n}`, [
					`10 · ${n} = ${10 * n}`,
					`2 · ${n} = ${2 * n}`,
					`${10 * n} − ${2 * n} = ${8 * n}`
				]),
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

/** Strategy for a fact as displayed. Squares keep a square hint but borrow the derivation. */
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
			title: base.title,
			steps: base.steps,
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
		...derivation('Tenk gange', [
			`${quotient} · ${divisor} = ${product}`,
			`${product} : ${divisor} = ${quotient}`
		]),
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
	// "13 + 7 = 20", "20 · 10 = 200", "3 · 7 = 21", "200 + 21 = 221"
	const lines = steps.map((step) => step.text.replace('?', String(display.answer)));
	return { key: 'big', hint: steps[0].text, ...derivation('Steg for steg', lines), array: null };
}

/**
 * The hint ladder for the drill, least help first: the strategy in words, then its calculations
 * one at a time with the last answer hidden ("60 : 2 = ?"), then the picture. The same lines as
 * the error model, so a child who asked for a hint recognises the derivation there, but never
 * the answer, so a hinted answer is still the child's own. Division skips the calculations: both
 * lines contain the quotient. The big table has four titled steps and no picture.
 */
export function hintStepsFor(fact: Fact, display: FactDisplay): HintStep[] {
	if (fact.op === 'big-multiplication') {
		return bigSteps(display.left, display.right).map((step) => ({ kind: 'text', ...step }));
	}
	const s = strategyFor(fact, display);
	const steps: HintStep[] = [{ kind: 'text', text: s.hint }];
	if (fact.op === 'multiplication') {
		const last = s.steps.length - 1;
		for (const [index, step] of s.steps.entries()) {
			steps.push({ kind: 'text', text: index === last ? step.replace(/= \d+$/, '= ?') : step });
		}
	}
	if (s.array) steps.push({ kind: 'array', array: s.array });
	return steps;
}
