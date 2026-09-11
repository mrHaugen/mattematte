import { describe, expect, it } from 'vitest';

import {
	activeProfile,
	createProfile,
	deleteProfile,
	ensureProfile,
	loadProfiles,
	PROFILE_EMOJIS,
	profileLabel,
	renameProfile,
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

	it('ensureProfile gives a fresh device one unnamed profile and leaves everything else alone', () => {
		const s = memoryStorage();
		const state = ensureProfile(s, idGen, 100, () => 0.99);
		expect(state.profiles).toHaveLength(1);
		const p = activeProfile(state)!;
		expect(p.name).toBe('');
		expect(p.emoji).toBe(PROFILE_EMOJIS.at(-1));
		expect(profileLabel(p)).toBe('deg');
		// idempotent
		expect(ensureProfile(s, idGen, 200, () => 0)).toEqual(state);
		// a device with profiles but none active gets the first one
		setActiveProfile(s, null);
		expect(ensureProfile(s, idGen, 300, () => 0).activeId).toBe(p.id);
		expect(loadProfiles(s).profiles).toHaveLength(1);
	});

	it('renameProfile trims the name, keeps the id and ignores unknown ids', () => {
		const s = memoryStorage();
		const p = createProfile(s, '', '🦊', idGen, 100);
		let state = renameProfile(s, p.id, '  Ada ', '🐼');
		expect(state.profiles).toEqual([{ ...p, name: 'Ada', emoji: '🐼' }]);
		expect(profileLabel(state.profiles[0])).toBe('Ada');
		state = renameProfile(s, 'nope', 'Bo', '🐸');
		expect(state.profiles[0].name).toBe('Ada');
	});

	it('drops a stale activeId when loading', () => {
		const s = memoryStorage({
			[keys.profiles()]: JSON.stringify({ v: 1, profiles: [], activeId: 'ghost' })
		});
		expect(loadProfiles(s).activeId).toBeNull();
	});
});
