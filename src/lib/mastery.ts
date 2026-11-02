// Per-fact record and the promotion/demotion rules. Pure; every function returns a copy.

import type { FactId } from './facts';

export type Status = 'new' | 'introducing' | 'learning' | 'known';

/**
 * scored: a real retrieval attempt (counts as evidence)
 * hinted: the child revealed a hint first (a correct answer is not evidence; a wrong one still counts as an error)
 * copy:   re-entering a fact that is on screen (after an intro or an error) — never evidence
 */
export type AttemptKind = 'scored' | 'hinted' | 'copy';

export interface RecentResult {
	ok: boolean;
	ms: number;
	typed: boolean;
	at: number;
}

export interface FactRecord {
	id: FactId;
	status: Status;
	/** last MASTERY.RECENT_WINDOW scored results (hinted-wrong lands here too) */
	recent: RecentResult[];
	/** exponential moving average over scored correct answers; null until the first */
	avgThinkMs: number | null;
	attempts: number;
	errors: number;
	hints: number;
	/** per-operation item counter when last asked; -1 = never */
	lastAskedIndex: number;
	introducedAt: number | null;
	updatedAt: number;
}

export const MASTERY = {
	RECENT_WINDOW: 5,
	/** last N scored results must be correct */
	KNOWN_STREAK: 3,
	/** and the average think time must be below this */
	KNOWN_MAX_THINK_MS: 3000,
	/** "nesten sikre" in the session summary */
	NEARLY_KNOWN_STREAK: 2,
	EMA_ALPHA: 0.4,
	/** used in scheduler weights before a fact has any timing */
	DEFAULT_THINK_MS: 3500
} as const;

export interface Attempt {
	kind: AttemptKind;
	ok: boolean;
	thinkMs: number;
	typed: boolean;
	at: number;
}

export function newRecord(id: FactId): FactRecord {
	return {
		id,
		status: 'new',
		recent: [],
		avgThinkMs: null,
		attempts: 0,
		errors: 0,
		hints: 0,
		lastAskedIndex: -1,
		introducedAt: null,
		updatedAt: 0
	};
}

/** new → introducing when the worked fact has been shown and copied. */
export function markIntroduced(r: FactRecord, itemIndex: number, at: number): FactRecord {
	return {
		...r,
		status: r.status === 'new' ? 'introducing' : r.status,
		introducedAt: r.introducedAt ?? at,
		lastAskedIndex: itemIndex,
		updatedAt: at
	};
}

export function markHintUsed(r: FactRecord, at: number): FactRecord {
	return { ...r, hints: r.hints + 1, updatedAt: at };
}

export function applyAttempt(r: FactRecord, a: Attempt, itemIndex: number): FactRecord {
	const base: FactRecord = { ...r, lastAskedIndex: itemIndex, updatedAt: a.at };

	if (a.kind === 'copy') return base;

	if (a.kind === 'hinted' && a.ok) {
		return { ...base, attempts: r.attempts + 1 };
	}

	const result: RecentResult = { ok: a.ok, ms: a.thinkMs, typed: a.typed, at: a.at };
	const recent = [...r.recent, result].slice(-MASTERY.RECENT_WINDOW);

	if (!a.ok) {
		return {
			...base,
			recent,
			attempts: r.attempts + 1,
			errors: r.errors + 1,
			status: r.status === 'known' ? 'learning' : r.status
		};
	}

	const avgThinkMs =
		r.avgThinkMs === null
			? a.thinkMs
			: MASTERY.EMA_ALPHA * a.thinkMs + (1 - MASTERY.EMA_ALPHA) * r.avgThinkMs;

	let status: Status = r.status === 'new' || r.status === 'introducing' ? 'learning' : r.status;
	if (
		status === 'learning' &&
		hasStreak(recent, MASTERY.KNOWN_STREAK) &&
		avgThinkMs < MASTERY.KNOWN_MAX_THINK_MS
	) {
		status = 'known';
	}

	return { ...base, recent, avgThinkMs, attempts: r.attempts + 1, status };
}

/** The last n scored results are all correct. Hinted answers are not scored, so a streak is unaided. */
export function hasStreak(recent: RecentResult[], n: number): boolean {
	return recent.length >= n && recent.slice(-n).every((x) => x.ok);
}

/** A learning fact whose last NEARLY_KNOWN_STREAK scored results are correct. */
export function isNearlyKnown(r: FactRecord): boolean {
	return r.status === 'learning' && hasStreak(r.recent, MASTERY.NEARLY_KNOWN_STREAK);
}
