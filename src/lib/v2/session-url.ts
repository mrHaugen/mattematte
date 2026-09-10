// Session config ⇄ search params, so "En gang til" and the back button stay trivial.
//   /v2/multiplication/okt?mode=path&limit=time&n=2
//   /v2/multiplication/okt?mode=tables&t=3,7,10&limit=count&n=20

import { factorRange, type Operation } from './facts';
import type { SessionConfig, SessionMode } from './session';
import type { AnswerMode, Limit } from './settings';

export const TIME_OPTIONS_MINUTES = [0.5, 1, 2, 5, 10, 20] as const;
export const COUNT_OPTIONS = [10, 20] as const;
export const DEFAULT_LIMIT: Limit = { kind: 'time', seconds: 120 };

export function parseTables(op: Operation, raw: string | null): number[] {
	if (!raw) return [];
	const { min, max } = factorRange(op);
	const out = new Set<number>();
	for (const part of raw.split(',')) {
		const n = Number(part.trim());
		if (Number.isInteger(n) && n >= min && n <= max) out.add(n);
	}
	return [...out].sort((a, b) => a - b);
}

export function parseLimit(limit: string | null, n: string | null, fallback: Limit): Limit {
	const value = Number(n);
	if (limit === 'count') {
		return Number.isInteger(value) && value > 0 ? { kind: 'count', items: value } : fallback;
	}
	if (limit === 'time') {
		return Number.isFinite(value) && value > 0 ? { kind: 'time', seconds: value * 60 } : fallback;
	}
	return fallback;
}

export function parseSessionParams(
	params: URLSearchParams,
	op: Operation,
	answerMode: AnswerMode,
	fallbackLimit: Limit = DEFAULT_LIMIT
): SessionConfig {
	const tables = params.get('mode') === 'tables' ? parseTables(op, params.get('t')) : [];
	const mode: SessionMode = tables.length > 0 ? { kind: 'tables', tables } : { kind: 'path' };
	return {
		op,
		mode,
		limit: parseLimit(params.get('limit'), params.get('n'), fallbackLimit),
		answerMode
	};
}

export function sessionUrl(op: Operation, config: Pick<SessionConfig, 'mode' | 'limit'>): string {
	const params = new URLSearchParams();
	params.set('mode', config.mode.kind);
	if (config.mode.kind === 'tables') params.set('t', config.mode.tables.join(','));
	params.set('limit', config.limit.kind);
	params.set(
		'n',
		String(config.limit.kind === 'time' ? config.limit.seconds / 60 : config.limit.items)
	);
	return `/v2/${op}/okt?${params.toString()}`;
}
