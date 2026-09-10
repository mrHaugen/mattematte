// App-wide reactive state: the active profile and its settings. The only v2
// module besides storage.browser.ts that knows about the browser.

import { browser } from '$app/env';

import {
	activeProfile,
	createProfile,
	deleteProfile,
	emptyProfiles,
	loadProfiles,
	setActiveProfile,
	type Profile,
	type ProfilesState
} from './profiles';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from './settings';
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
		this.profiles = loadProfiles(this.storage);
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

	removeProfile(id: string): void {
		this.profiles = deleteProfile(this.storage, id);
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
