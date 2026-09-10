// Simple local profiles so siblings can share a device. No accounts, no server.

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

export function saveProfiles(storage: StorageAdapter, state: ProfilesState): void {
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
