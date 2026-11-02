import { describe, expect, it } from 'vitest';

import { allFacts } from './facts';
import { applyAttempt } from './mastery';
import {
	freshOperationState,
	KEY_PREFIX,
	KEY_ROOT,
	keys,
	loadOperationState,
	memoryStorage,
	purgeOtherVersions,
	readVersioned,
	resetOperation,
	saveOperationState,
	SCHEMA_VERSION
} from './storage';

describe('operation state', () => {
	it('is fresh when nothing is stored', () => {
		const s = memoryStorage();
		const state = loadOperationState(s, 'p1', 'multiplication');
		expect(Object.keys(state.records)).toHaveLength(55);
		expect(state.itemCounter).toBe(0);
		expect(Object.values(state.records).every((r) => r.status === 'new')).toBe(true);
	});

	it('round-trips', () => {
		const s = memoryStorage();
		const state = freshOperationState('division');
		state.records['d:2x3'] = applyAttempt(
			state.records['d:2x3'],
			{ kind: 'scored', ok: true, thinkMs: 1000, typed: false, at: 5 },
			0
		);
		state.itemCounter = 1;
		saveOperationState(s, 'p1', 'division', state);
		expect(loadOperationState(s, 'p1', 'division')).toEqual(state);
	});

	it('is fresh on a version mismatch or garbage', () => {
		const s = memoryStorage({
			[keys.operation('p1', 'multiplication')]: JSON.stringify({ v: 999, records: {} })
		});
		expect(loadOperationState(s, 'p1', 'multiplication')).toEqual(
			freshOperationState('multiplication')
		);
		s.set(keys.operation('p1', 'multiplication'), '{not json');
		expect(loadOperationState(s, 'p1', 'multiplication')).toEqual(
			freshOperationState('multiplication')
		);
	});

	it('fills in records missing from an older blob', () => {
		const s = memoryStorage();
		const partial = { v: SCHEMA_VERSION, records: {}, itemCounter: 3 };
		s.set(keys.operation('p1', 'big-multiplication'), JSON.stringify(partial));
		const state = loadOperationState(s, 'p1', 'big-multiplication');
		expect(Object.keys(state.records)).toHaveLength(allFacts('big-multiplication').length);
		expect(state.itemCounter).toBe(3);
	});

	it('reset removes only that operation for that profile', () => {
		const s = memoryStorage();
		saveOperationState(s, 'p1', 'multiplication', freshOperationState('multiplication'));
		saveOperationState(s, 'p1', 'division', freshOperationState('division'));
		saveOperationState(s, 'p2', 'multiplication', freshOperationState('multiplication'));
		resetOperation(s, 'p1', 'multiplication');
		expect(s.get(keys.operation('p1', 'multiplication'))).toBeNull();
		expect(s.get(keys.operation('p1', 'division'))).not.toBeNull();
		expect(s.get(keys.operation('p2', 'multiplication'))).not.toBeNull();
	});
});

describe('keys and versions', () => {
	it('only ever writes prefixed keys', () => {
		const s = memoryStorage();
		saveOperationState(s, 'p1', 'multiplication', freshOperationState('multiplication'));
		expect(s.keys().every((k) => k.startsWith(KEY_PREFIX))).toBe(true);
	});

	it('purgeOtherVersions removes only mm:v2 keys with another version', () => {
		const s = memoryStorage({
			[`${KEY_ROOT}0:p1:multiplication`]: '{}',
			[`${KEY_PREFIX}p1:multiplication`]: '{}',
			multiplicationTable: '[]',
			selectedMultiplicationTables: '2,3'
		});
		const removed = purgeOtherVersions(s);
		expect(removed).toEqual([`${KEY_ROOT}0:p1:multiplication`]);
		expect(s.keys().sort()).toEqual(
			[
				`${KEY_PREFIX}p1:multiplication`,
				'multiplicationTable',
				'selectedMultiplicationTables'
			].sort()
		);
	});

	it('readVersioned rejects non-objects and wrong versions', () => {
		const s = memoryStorage({ a: '42', b: JSON.stringify({ v: SCHEMA_VERSION, x: 1 }) });
		expect(readVersioned(s, 'a')).toBeNull();
		expect(readVersioned(s, 'b')).toEqual({ v: SCHEMA_VERSION, x: 1 });
		expect(readVersioned(s, 'b', SCHEMA_VERSION + 1)).toBeNull();
	});
});
