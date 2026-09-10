// Injected randomness so every pure module is deterministic under test.

export type Rng = () => number;

/** mulberry32: small, fast, deterministic. Good enough for tests and practice scheduling. */
export function seededRng(seed: number): Rng {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** The only place Math.random is allowed; the UI injects this into the pure modules. */
export const mathRandomRng: Rng = () => Math.random();

/** Integer in [min, max], both inclusive. */
export function randInt(min: number, max: number, rng: Rng): number {
	return min + Math.floor(rng() * (max - min + 1));
}

/** Fisher–Yates on a copy; the input is never mutated. */
export function shuffle<T>(values: readonly T[], rng: Rng): T[] {
	const out = [...values];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Roulette-wheel selection. Weights must be non-negative; at least one must be positive. */
export function pickWeighted<T>(items: readonly T[], weights: readonly number[], rng: Rng): T {
	if (items.length === 0) throw new Error('pickWeighted: no items');
	if (items.length !== weights.length) throw new Error('pickWeighted: items/weights mismatch');
	let total = 0;
	for (const w of weights) total += w;
	if (total <= 0) return items[Math.floor(rng() * items.length)];
	let r = rng() * total;
	for (let i = 0; i < items.length; i++) {
		r -= weights[i];
		if (r < 0) return items[i];
	}
	return items[items.length - 1];
}
