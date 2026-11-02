// One-time translation of what the first version of the app (until Nov 2026) kept in
// localStorage into the mastery model, then removal of those keys.
//
// v1 stored, per question and per direction (3·7 and 7·3 apart; 21:3 and 21:7 apart), lifetime
// `correct` and `incorrect` counters and the think time of the last correct answer (3500 until
// one). No order of answers, so the "last five" cannot be rebuilt. The translation is therefore
// coarse on purpose, and that is safe: a fact wrongly marked known drops to learning at its
// first error, a fact wrongly marked learning is known after three fast correct answers. The
// gain is that a child who could the 2s, 5s and 10s starts the path where they stand.

import { allFacts, factId, type FactId, type Operation } from './facts';
import { MASTERY, type FactRecord } from './mastery';
import { loadSettings, saveSettings } from './settings';
import {
	freshOperationState,
	loadOperationState,
	saveOperationState,
	type StorageAdapter
} from './storage';

export const V1 = {
	/** known needs this many correct answers in v1 … */
	KNOWN_MIN_CORRECT: 5,
	/** … with at most this share of errors … */
	KNOWN_MAX_ERROR_RATE: 0.2,
	/** … and a last think time below MASTERY.KNOWN_MAX_THINK_MS. v1's initial think time: */
	UNANSWERED_THINK_MS: 3500
} as const;

const TABLE_KEY: Record<Operation, string> = {
	multiplication: 'multiplicationTable',
	division: 'divisionTable',
	'big-multiplication': 'big-multiplicationTable'
};
const SELECTED_KEY: Record<Operation, string> = {
	multiplication: 'selectedMultiplicationTables',
	division: 'selectedDivisionTables',
	'big-multiplication': 'selectedBigMultiplicationTables'
};
const OPERATIONS = Object.keys(TABLE_KEY) as Operation[];

interface V1Question {
	A: number;
	B: number;
	answer: number;
	thinkTime: number;
	correct: number;
	incorrect: number;
}

function isV1Question(q: unknown): q is V1Question {
	if (typeof q !== 'object' || q === null) return false;
	const x = q as Record<string, unknown>;
	return ['A', 'B', 'answer', 'thinkTime', 'correct', 'incorrect'].every(
		(k) => typeof x[k] === 'number' && Number.isFinite(x[k])
	);
}

/** The canonical fact a v1 question is about; division questions are "product : divisor = quotient". */
function idOf(op: Operation, q: V1Question): FactId | null {
	if (op === 'division') {
		if (q.B * q.answer !== q.A) return null;
		return factId(op, q.B, q.answer);
	}
	if (q.A * q.B !== q.answer) return null;
	return factId(op, q.A, q.B);
}

/**
 * Records for the facts v1 has evidence about (asked at least once), keyed by canonical id.
 * Both directions of a fact are merged: counters are summed, the think time is the mean of the
 * directions that have a correct answer.
 */
export function translateV1(
	op: Operation,
	questions: unknown,
	now: number
): Record<FactId, FactRecord> {
	const out: Record<FactId, FactRecord> = {};
	if (!Array.isArray(questions)) return out;
	const known = new Set(allFacts(op).map((f) => f.id));
	const sums = new Map<FactId, { correct: number; incorrect: number; thinks: number[] }>();
	for (const q of questions) {
		if (!isV1Question(q)) continue;
		const id = idOf(op, q);
		if (!id || !known.has(id)) continue;
		const s = sums.get(id) ?? { correct: 0, incorrect: 0, thinks: [] };
		s.correct += Math.max(0, Math.floor(q.correct));
		s.incorrect += Math.max(0, Math.floor(q.incorrect));
		if (q.correct > 0 && q.thinkTime > 0) s.thinks.push(q.thinkTime);
		sums.set(id, s);
	}
	for (const [id, s] of sums) {
		const attempts = s.correct + s.incorrect;
		if (attempts === 0) continue;
		const think =
			s.thinks.length > 0 ? s.thinks.reduce((a, b) => a + b, 0) / s.thinks.length : null;
		const isKnown =
			s.correct >= V1.KNOWN_MIN_CORRECT &&
			s.incorrect / attempts <= V1.KNOWN_MAX_ERROR_RATE &&
			think !== null &&
			think < MASTERY.KNOWN_MAX_THINK_MS;
		out[id] = {
			id,
			status: isKnown ? 'known' : 'learning',
			recent: isKnown
				? Array.from({ length: MASTERY.KNOWN_STREAK }, () => ({
						ok: true,
						ms: think as number,
						typed: false,
						at: now
					}))
				: [],
			avgThinkMs: think,
			attempts,
			errors: s.incorrect,
			hints: 0,
			lastAskedIndex: -1,
			introducedAt: now,
			updatedAt: now
		};
	}
	return out;
}

/** "2,3,10" → [2, 3, 10], within the operation's factor range, unique and sorted. */
export function translateV1Tables(op: Operation, raw: string | null): number[] {
	if (!raw) return [];
	const ids = new Set(allFacts(op).flatMap((f) => [f.a, f.b]));
	const tables = raw
		.split(',')
		.map((s) => Number(s.trim()))
		.filter((n) => Number.isInteger(n) && ids.has(n));
	return [...new Set(tables)].sort((a, b) => a - b);
}

export interface V1Migration {
	/** facts given a status per operation */
	migrated: Partial<Record<Operation, number>>;
	/** v1 keys removed */
	removed: string[];
}

/**
 * Translates v1's data into the profile (only into operations it has not practised yet) and
 * removes v1's keys. Idempotent: a second call finds nothing.
 */
export function migrateV1(storage: StorageAdapter, profileId: string, now: number): V1Migration {
	const result: V1Migration = { migrated: {}, removed: [] };
	const settings = loadSettings(storage, profileId);
	let settingsChanged = false;

	for (const op of OPERATIONS) {
		const raw = storage.get(TABLE_KEY[op]);
		if (raw !== null) {
			let parsed: unknown = null;
			try {
				parsed = JSON.parse(raw);
			} catch {
				/* unreadable: just removed below */
			}
			const records = translateV1(op, parsed, now);
			const current = loadOperationState(storage, profileId, op);
			const untouched = Object.values(current.records).every(
				(r) => r.attempts === 0 && r.status === 'new'
			);
			const count = Object.keys(records).length;
			if (count > 0 && untouched) {
				const state = freshOperationState(op);
				Object.assign(state.records, records);
				saveOperationState(storage, profileId, op, state);
				result.migrated[op] = count;
			}
			storage.remove(TABLE_KEY[op]);
			result.removed.push(TABLE_KEY[op]);
		}

		const selected = storage.get(SELECTED_KEY[op]);
		if (selected !== null) {
			const tables = translateV1Tables(op, selected);
			if (tables.length > 0 && !settings.lastTables[op]) {
				settings.lastTables = { ...settings.lastTables, [op]: tables };
				settingsChanged = true;
			}
			storage.remove(SELECTED_KEY[op]);
			result.removed.push(SELECTED_KEY[op]);
		}
	}
	if (settingsChanged) saveSettings(storage, profileId, settings);
	return result;
}
