// The fact universe: canonical ids, family order, table filtering and display orientation.
// Multiplication and division share the same canonical pair (the "fact triangle"):
// d:3x7 is shown as 21 : 7 or 21 : 3. Records are still kept per operation.

import type { Rng } from './rng';

export type Operation = 'multiplication' | 'division' | 'big-multiplication';
export const OPERATIONS: readonly Operation[] = [
	'multiplication',
	'division',
	'big-multiplication'
];

export function isOperation(value: string | undefined): value is Operation {
	return (OPERATIONS as readonly string[]).includes(value ?? '');
}

/** `m:3x7`, `d:3x7`, `b:13x17` — always a <= b. */
export type FactId = string;

export interface Fact {
	id: FactId;
	op: Operation;
	a: number;
	b: number;
	product: number;
}

/** What the child sees for one item; orientation is chosen per item. */
export interface FactDisplay {
	left: number;
	right: number;
	symbol: '×' | ':';
	answer: number;
	/** e.g. '6 × 8' or '48 : 6' — for aria labels and worked lines */
	text: string;
}

const PREFIX: Record<Operation, string> = {
	multiplication: 'm',
	division: 'd',
	'big-multiplication': 'b'
};
const OP_BY_PREFIX: Record<string, Operation> = {
	m: 'multiplication',
	d: 'division',
	b: 'big-multiplication'
};

export function factorRange(op: Operation): { min: number; max: number } {
	return op === 'big-multiplication' ? { min: 11, max: 19 } : { min: 1, max: 10 };
}

export function factId(op: Operation, a: number, b: number): FactId {
	const [lo, hi] = a <= b ? [a, b] : [b, a];
	return `${PREFIX[op]}:${lo}x${hi}`;
}

export function makeFact(op: Operation, a: number, b: number): Fact {
	const [lo, hi] = a <= b ? [a, b] : [b, a];
	return { id: factId(op, lo, hi), op, a: lo, b: hi, product: lo * hi };
}

export function parseFactId(id: FactId): Fact {
	const m = /^([mdb]):(\d+)x(\d+)$/.exec(id);
	if (!m) throw new Error(`Invalid fact id: ${id}`);
	return makeFact(OP_BY_PREFIX[m[1]], Number(m[2]), Number(m[3]));
}

const factCache = new Map<Operation, Fact[]>();

/** All canonical facts for an operation: 55 for 1–10, 45 for 11–19. */
export function allFacts(op: Operation): Fact[] {
	let facts = factCache.get(op);
	if (!facts) {
		const { min, max } = factorRange(op);
		facts = [];
		for (let a = min; a <= max; a++) {
			for (let b = a; b <= max; b++) facts.push(makeFact(op, a, b));
		}
		factCache.set(op, facts);
	}
	return facts;
}

/** Facts where either factor is one of the selected tables. */
export function tableFacts(op: Operation, tables: readonly number[]): FactId[] {
	const set = new Set(tables);
	return allFacts(op)
		.filter((f) => set.has(f.a) || set.has(f.b))
		.map((f) => f.id);
}

/** The tables a fact belongs to. */
export function familyOf(fact: Fact): number[] {
	return fact.a === fact.b ? [fact.a] : [fact.a, fact.b];
}

export type Family = number | 'squares';

/**
 * Research-backed order: 2s, 10s, 5s first (skip counting), then 1s, then the
 * remaining squares, then the harder families derived from known ones.
 * The big table starts with the easy patterns (11, 12, 15) and then goes up.
 */
export const FAMILY_ORDER = {
	small: [2, 10, 5, 1, 'squares', 3, 4, 6, 9, 7, 8],
	big: [11, 12, 15, 13, 14, 16, 17, 18, 19]
} as const satisfies Record<string, readonly Family[]>;

export function familyOrderFor(op: Operation): readonly Family[] {
	return op === 'big-multiplication' ? FAMILY_ORDER.big : FAMILY_ORDER.small;
}

/** Every fact exactly once, family by family, co-factor ascending. Defines which `new` fact comes next. */
export function pathOrder(op: Operation): FactId[] {
	const seen = new Set<FactId>();
	const out: FactId[] = [];
	const facts = allFacts(op);
	for (const family of familyOrderFor(op)) {
		const members =
			family === 'squares'
				? facts.filter((f) => f.a === f.b)
				: facts
						.filter((f) => f.a === family || f.b === family)
						.sort((x, y) => otherFactor(x, family) - otherFactor(y, family));
		for (const f of members) {
			if (seen.has(f.id)) continue;
			seen.add(f.id);
			out.push(f.id);
		}
	}
	// Safety net: anything the family list did not cover
	for (const f of facts) {
		if (!seen.has(f.id)) out.push(f.id);
	}
	return out;
}

function otherFactor(fact: Fact, family: number): number {
	return fact.a === family ? fact.b : fact.a;
}

/** Random orientation: 6 × 8 or 8 × 6; 48 : 6 or 48 : 8. Squares have one form. */
export function displayFor(fact: Fact, rng: Rng): FactDisplay {
	const swap = fact.a !== fact.b && rng() < 0.5;
	const x = swap ? fact.b : fact.a;
	const y = swap ? fact.a : fact.b;
	if (fact.op === 'division') {
		// product : x = y
		return { left: fact.product, right: x, symbol: ':', answer: y, text: `${fact.product} : ${x}` };
	}
	return { left: x, right: y, symbol: '×', answer: fact.product, text: `${x} × ${y}` };
}
