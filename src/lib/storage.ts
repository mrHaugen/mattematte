// Storage adapter and versioned (de)serialisation. Nothing here touches the browser.

import { allFacts, type FactId, type Operation } from './facts';
import { newRecord, type FactRecord } from './mastery';

export const SCHEMA_VERSION = 1;
export const KEY_ROOT = 'mm:v2:';
export const KEY_PREFIX = `${KEY_ROOT}${SCHEMA_VERSION}:`;

export interface StorageAdapter {
	get(key: string): string | null;
	set(key: string, value: string): void;
	remove(key: string): void;
	/** every key this adapter can see (the browser adapter filters on KEY_ROOT) */
	keys(): string[];
}

export function memoryStorage(initial: Record<string, string> = {}): StorageAdapter {
	const map = new Map(Object.entries(initial));
	return {
		get: (k) => map.get(k) ?? null,
		set: (k, v) => void map.set(k, v),
		remove: (k) => void map.delete(k),
		keys: () => [...map.keys()]
	};
}

export const keys = {
	profiles: () => `${KEY_PREFIX}profiles`,
	profilePrefix: (profileId: string) => `${KEY_PREFIX}${profileId}:`,
	settings: (profileId: string) => `${KEY_PREFIX}${profileId}:settings`,
	operation: (profileId: string, op: Operation) => `${KEY_PREFIX}${profileId}:${op}`
};

/** Parse a versioned JSON blob; null on missing key, parse error or version mismatch. */
export function readVersioned<T extends { v: number }>(
	storage: StorageAdapter,
	key: string,
	version: number = SCHEMA_VERSION
): T | null {
	const raw = storage.get(key);
	if (raw === null) return null;
	try {
		const parsed = JSON.parse(raw) as unknown;
		if (typeof parsed !== 'object' || parsed === null) return null;
		if ((parsed as { v?: unknown }).v !== version) return null;
		return parsed as T;
	} catch {
		return null;
	}
}

export function writeJson(storage: StorageAdapter, key: string, value: unknown): void {
	storage.set(key, JSON.stringify(value));
}

export interface OperationState {
	v: number;
	records: Record<FactId, FactRecord>;
	itemCounter: number;
}

export function freshOperationState(op: Operation): OperationState {
	const records: Record<FactId, FactRecord> = {};
	for (const f of allFacts(op)) records[f.id] = newRecord(f.id);
	return { v: SCHEMA_VERSION, records, itemCounter: 0 };
}

/** Fresh state on missing/invalid/mismatched data; missing fact records are filled in. */
export function loadOperationState(
	storage: StorageAdapter,
	profileId: string,
	op: Operation
): OperationState {
	const stored = readVersioned<OperationState>(storage, keys.operation(profileId, op));
	if (!stored || typeof stored.records !== 'object' || stored.records === null) {
		return freshOperationState(op);
	}
	const records: Record<FactId, FactRecord> = {};
	for (const f of allFacts(op)) records[f.id] = stored.records[f.id] ?? newRecord(f.id);
	return {
		v: SCHEMA_VERSION,
		records,
		itemCounter: Number.isFinite(stored.itemCounter) ? stored.itemCounter : 0
	};
}

export function saveOperationState(
	storage: StorageAdapter,
	profileId: string,
	op: Operation,
	state: OperationState
): void {
	writeJson(storage, keys.operation(profileId, op), { ...state, v: SCHEMA_VERSION });
}

export function resetOperation(storage: StorageAdapter, profileId: string, op: Operation): void {
	storage.remove(keys.operation(profileId, op));
}

/** Remove every mm:v2 key written under a different schema version. Returns the removed keys. */
export function purgeOtherVersions(storage: StorageAdapter): string[] {
	const removed: string[] = [];
	for (const key of storage.keys()) {
		if (!key.startsWith(KEY_ROOT)) continue;
		if (key.startsWith(KEY_PREFIX)) continue;
		storage.remove(key);
		removed.push(key);
	}
	return removed;
}
