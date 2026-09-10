import { describe, expect, it } from 'vitest';

import {
	activeProfile,
	createProfile,
	deleteProfile,
	loadProfiles,
	setActiveProfile
} from './profiles';
import { freshOperationState, keys, memoryStorage, saveOperationState } from './storage';

let n = 0;
const idGen = () => `id${++n}`;

describe('profiles', () => {
	it('starts empty', () => {
		expect(loadProfiles(memoryStorage())).toEqual({ v: 1, profiles: [], activeId: null });
	});

	it('create makes the new profile active and trims the name', () => {
		const s = memoryStorage();
		const p = createProfile(s, '  Ada ', '🦊', idGen, 100);
		expect(p.name).toBe('Ada');
		const state = loadProfiles(s);
		expect(state.profiles).toEqual([p]);
		expect(activeProfile(state)).toEqual(p);
	});

	it('setActiveProfile ignores unknown ids', () => {
		const s = memoryStorage();
		const p = createProfile(s, 'Ada', '🦊', idGen, 100);
		expect(setActiveProfile(s, 'nope').activeId).toBeNull();
		expect(setActiveProfile(s, p.id).activeId).toBe(p.id);
	});

	it('delete removes the profile, its data, and clears active if needed', () => {
		const s = memoryStorage();
		const a = createProfile(s, 'Ada', '🦊', idGen, 100);
		const b = createProfile(s, 'Bo', '🐼', idGen, 101);
		saveOperationState(s, a.id, 'multiplication', freshOperationState('multiplication'));
		saveOperationState(s, b.id, 'multiplication', freshOperationState('multiplication'));

		let state = deleteProfile(s, a.id);
		expect(state.profiles.map((p) => p.id)).toEqual([b.id]);
		expect(state.activeId).toBe(b.id);
		expect(s.get(keys.operation(a.id, 'multiplication'))).toBeNull();
		expect(s.get(keys.operation(b.id, 'multiplication'))).not.toBeNull();

		state = deleteProfile(s, b.id);
		expect(state.activeId).toBeNull();
		expect(state.profiles).toEqual([]);
	});

	it('drops a stale activeId when loading', () => {
		const s = memoryStorage({
			[keys.profiles()]: JSON.stringify({ v: 1, profiles: [], activeId: 'ghost' })
		});
		expect(loadProfiles(s).activeId).toBeNull();
	});
});
