// Simple local profiles so siblings can share a device. No accounts, no server, and no sign-up:
// the first visit gets an unnamed profile, so a whole class can start without a teacher going
// from desk to desk. A name is something a profile can be given later.

import { keys, readVersioned, writeJson, SCHEMA_VERSION, type StorageAdapter } from './storage';

export interface Profile {
	id: string;
	name: string;
	emoji: string;
	createdAt: number;
}

export interface ProfilesState {
	v: number;
	profiles: Profile[];
	activeId: string | null;
}

export const PROFILE_EMOJIS = [
	'🦊',
	'🐼',
	'🦄',
	'🐸',
	'🐙',
	'🦖',
	'🐧',
	'🦁',
	'🐨',
	'🐝',
	'🦋',
	'🐬'
] as const;

export function emptyProfiles(): ProfilesState {
	return { v: SCHEMA_VERSION, profiles: [], activeId: null };
}

export function loadProfiles(storage: StorageAdapter): ProfilesState {
	const stored = readVersioned<ProfilesState>(storage, keys.profiles());
	if (!stored || !Array.isArray(stored.profiles)) return emptyProfiles();
	const profiles = stored.profiles.filter(
		(p): p is Profile => typeof p?.id === 'string' && typeof p?.name === 'string'
	);
	const activeId = profiles.some((p) => p.id === stored.activeId) ? stored.activeId : null;
	return { v: SCHEMA_VERSION, profiles, activeId };
}

function saveProfiles(storage: StorageAdapter, state: ProfilesState): void {
	writeJson(storage, keys.profiles(), { ...state, v: SCHEMA_VERSION });
}

/** Creates the profile and makes it active. */
export function createProfile(
	storage: StorageAdapter,
	name: string,
	emoji: string,
	idGen: () => string,
	now: number
): Profile {
	const state = loadProfiles(storage);
	const profile: Profile = { id: idGen(), name: name.trim(), emoji, createdAt: now };
	saveProfiles(storage, {
		...state,
		profiles: [...state.profiles, profile],
		activeId: profile.id
	});
	return profile;
}

/**
 * Makes sure there is an active profile: creates an unnamed one with a random figure when the
 * device has none, or activates the first when none is active. Idempotent.
 */
export function ensureProfile(
	storage: StorageAdapter,
	idGen: () => string,
	now: number,
	rng: () => number
): ProfilesState {
	const state = loadProfiles(storage);
	if (activeProfile(state)) return state;
	if (state.profiles.length > 0) return setActiveProfile(storage, state.profiles[0].id);
	const emoji = PROFILE_EMOJIS[Math.floor(rng() * PROFILE_EMOJIS.length)];
	createProfile(storage, '', emoji, idGen, now);
	return loadProfiles(storage);
}

export function renameProfile(
	storage: StorageAdapter,
	id: string,
	name: string,
	emoji: string
): ProfilesState {
	const state = loadProfiles(storage);
	const next = {
		...state,
		profiles: state.profiles.map((p) => (p.id === id ? { ...p, name: name.trim(), emoji } : p))
	};
	saveProfiles(storage, next);
	return next;
}

/** What to call a profile in running text; an unnamed one is simply "deg". */
export function profileLabel(profile: Profile): string {
	return profile.name || 'deg';
}

export function setActiveProfile(storage: StorageAdapter, id: string | null): ProfilesState {
	const state = loadProfiles(storage);
	const next = { ...state, activeId: state.profiles.some((p) => p.id === id) ? id : null };
	saveProfiles(storage, next);
	return next;
}

/** Removes the profile and everything stored under it. */
export function deleteProfile(storage: StorageAdapter, id: string): ProfilesState {
	const state = loadProfiles(storage);
	const prefix = keys.profilePrefix(id);
	for (const key of storage.keys()) {
		if (key.startsWith(prefix)) storage.remove(key);
	}
	const next: ProfilesState = {
		...state,
		profiles: state.profiles.filter((p) => p.id !== id),
		activeId: state.activeId === id ? null : state.activeId
	};
	saveProfiles(storage, next);
	return next;
}

export function activeProfile(state: ProfilesState): Profile | null {
	return state.profiles.find((p) => p.id === state.activeId) ?? null;
}
