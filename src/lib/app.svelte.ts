// App-wide reactive state: the active profile and its settings. The only
// module besides storage.browser.ts that knows about the browser.

import { browser } from '$app/env';

import {
	activeProfile,
	createProfile,
	deleteProfile,
	emptyProfiles,
	ensureProfile,
	loadProfiles,
	renameProfile,
	setActiveProfile,
	type Profile,
	type ProfilesState
} from './profiles';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from './settings';
import { migrateV1 } from './migrate-v1';
import { memoryStorage, purgeOtherVersions, type StorageAdapter } from './storage';
import { localStorageAdapter } from './storage.browser';

function generateId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

class App {
	/** Memory-backed until init() swaps in localStorage, so nothing crashes before then. */
	storage: StorageAdapter = memoryStorage();
	initialized = $state(false);
	profiles = $state<ProfilesState>(emptyProfiles());
	settings = $state<Settings>(DEFAULT_SETTINGS);

	get profile(): Profile | null {
		return activeProfile(this.profiles);
	}

	/** Idempotent; a no-op outside the browser. */
	init(): void {
		if (this.initialized || !browser) return;
		this.storage = localStorageAdapter();
		purgeOtherVersions(this.storage);
		// There is always an active profile, so nothing has to be set up before playing
		this.profiles = ensureProfile(this.storage, generateId, Date.now(), Math.random);
		// What the first version of the app knew about this device goes into that profile
		const profile = this.profile;
		if (profile) migrateV1(this.storage, profile.id, Date.now());
		this.reloadSettings();
		this.initialized = true;
	}

	selectProfile(id: string): void {
		this.profiles = setActiveProfile(this.storage, id);
		this.reloadSettings();
	}

	addProfile(name: string, emoji: string): Profile {
		const profile = createProfile(this.storage, name, emoji, generateId, Date.now());
		this.profiles = loadProfiles(this.storage);
		this.reloadSettings();
		return profile;
	}

	/** Names (or renames) the active profile and sets its figure. */
	nameProfile(name: string, emoji: string): void {
		const profile = this.profile;
		if (!profile) return;
		this.profiles = renameProfile(this.storage, profile.id, name, emoji);
	}

	removeProfile(id: string): void {
		deleteProfile(this.storage, id);
		// Deleting the active (or the only) profile never leaves the app without one
		this.profiles = ensureProfile(this.storage, generateId, Date.now(), Math.random);
		this.reloadSettings();
	}

	updateSettings(patch: Partial<Settings>): void {
		this.settings = { ...this.settings, ...patch };
		const profile = this.profile;
		if (profile) saveSettings(this.storage, profile.id, this.settings);
	}

	private reloadSettings(): void {
		const profile = this.profile;
		this.settings = profile
			? loadSettings(this.storage, profile.id)
			: { ...DEFAULT_SETTINGS, lastTables: {} };
	}
}

export const app = new App();
