// Per-profile settings.

import type { Operation } from './facts';
import { keys, readVersioned, writeJson, SCHEMA_VERSION, type StorageAdapter } from './storage';

export type InputMode = 'buttons' | 'numpad';
/** auto: buttons for new/introducing facts, numpad once a fact is learning/known */
export type AnswerMode = 'auto' | InputMode;

export type Limit = { kind: 'time'; seconds: number } | { kind: 'count'; items: number };

export interface Settings {
	v: number;
	answerMode: AnswerMode;
	defaultLimit: Limit;
	/** last manual table selection per operation */
	lastTables: Partial<Record<Operation, number[]>>;
}

export const DEFAULT_SETTINGS: Settings = {
	v: SCHEMA_VERSION,
	answerMode: 'auto',
	defaultLimit: { kind: 'time', seconds: 120 },
	lastTables: {}
};

export function loadSettings(storage: StorageAdapter, profileId: string): Settings {
	const stored = readVersioned<Partial<Settings> & { v: number }>(
		storage,
		keys.settings(profileId)
	);
	if (!stored) return { ...DEFAULT_SETTINGS, lastTables: {} };
	return {
		v: SCHEMA_VERSION,
		answerMode: isAnswerMode(stored.answerMode) ? stored.answerMode : DEFAULT_SETTINGS.answerMode,
		defaultLimit: isLimit(stored.defaultLimit)
			? stored.defaultLimit
			: DEFAULT_SETTINGS.defaultLimit,
		lastTables:
			typeof stored.lastTables === 'object' && stored.lastTables !== null ? stored.lastTables : {}
	};
}

export function saveSettings(storage: StorageAdapter, profileId: string, settings: Settings): void {
	writeJson(storage, keys.settings(profileId), { ...settings, v: SCHEMA_VERSION });
}

function isAnswerMode(v: unknown): v is AnswerMode {
	return v === 'auto' || v === 'buttons' || v === 'numpad';
}

function isLimit(v: unknown): v is Limit {
	if (typeof v !== 'object' || v === null) return false;
	const l = v as { kind?: unknown; seconds?: unknown; items?: unknown };
	if (l.kind === 'time') return typeof l.seconds === 'number' && l.seconds > 0;
	if (l.kind === 'count') return typeof l.items === 'number' && l.items > 0;
	return false;
}
