// Progress views over the per-fact records: the grid, counts per status, per-table progress
// and the recommended next table in the research order.

import {
	factId,
	factorRange,
	familyOrderFor,
	tableFacts,
	type FactId,
	type Operation
} from './facts';
import type { FactRecord, Status } from './mastery';

export interface ProgressCell {
	id: FactId;
	a: number;
	b: number;
	status: Status;
	record: FactRecord;
}

/** rows = a, cols = b over the operation's factor range; (3,7) and (7,3) share a record. */
export function gridFor(op: Operation, records: Record<FactId, FactRecord>): ProgressCell[][] {
	const { min, max } = factorRange(op);
	const rows: ProgressCell[][] = [];
	for (let a = min; a <= max; a++) {
		const row: ProgressCell[] = [];
		for (let b = min; b <= max; b++) {
			const id = factId(op, a, b);
			const record = records[id];
			row.push({ id, a, b, status: record?.status ?? 'new', record });
		}
		rows.push(row);
	}
	return rows;
}

export function statusCounts(
	op: Operation,
	records: Record<FactId, FactRecord>
): Record<Status, number> {
	const counts: Record<Status, number> = { new: 0, introducing: 0, learning: 0, known: 0 };
	const { min, max } = factorRange(op);
	for (let a = min; a <= max; a++) {
		for (let b = a; b <= max; b++) {
			counts[records[factId(op, a, b)]?.status ?? 'new']++;
		}
	}
	return counts;
}

export interface FamilyProgress {
	table: number;
	counts: Record<Status, number>;
	total: number;
}

/** Per table (1–10 or 11–19), counting every fact that touches it. */
export function familyProgress(
	op: Operation,
	records: Record<FactId, FactRecord>
): FamilyProgress[] {
	const { min, max } = factorRange(op);
	const out: FamilyProgress[] = [];
	for (let table = min; table <= max; table++) {
		const ids = tableFacts(op, [table]);
		const counts: Record<Status, number> = { new: 0, introducing: 0, learning: 0, known: 0 };
		for (const id of ids) counts[records[id]?.status ?? 'new']++;
		out.push({ table, counts, total: ids.length });
	}
	return out;
}

/** First table in the research order that still has a `new` fact; null when everything is started. */
export function recommendedNextTable(
	op: Operation,
	records: Record<FactId, FactRecord>
): number | null {
	for (const family of familyOrderFor(op)) {
		if (family === 'squares') continue;
		const ids = tableFacts(op, [family]);
		if (ids.some((id) => (records[id]?.status ?? 'new') === 'new')) return family;
	}
	return null;
}

/** "2,4 s" in Norwegian notation, or "–" when there is no timing yet. */
export function formatThinkTime(ms: number | null): string {
	if (ms === null) return '–';
	return `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
}
