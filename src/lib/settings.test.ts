import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settings';
import { keys, memoryStorage } from './storage';

describe('settings', () => {
	it('returns defaults when nothing is stored', () => {
		expect(loadSettings(memoryStorage(), 'p1')).toEqual(DEFAULT_SETTINGS);
	});

	it('round-trips', () => {
		const s = memoryStorage();
		saveSettings(s, 'p1', {
			...DEFAULT_SETTINGS,
			answerMode: 'numpad',
			defaultLimit: { kind: 'count', items: 20 },
			lastTables: { multiplication: [3, 7] }
		});
		expect(loadSettings(s, 'p1')).toEqual({
			v: 1,
			answerMode: 'numpad',
			defaultLimit: { kind: 'count', items: 20 },
			lastTables: { multiplication: [3, 7] }
		});
	});

	it('falls back per field on invalid values', () => {
		const s = memoryStorage({
			[keys.settings('p1')]: JSON.stringify({
				v: 1,
				answerMode: 'voice',
				defaultLimit: { kind: 'time', seconds: -5 },
				lastTables: 'x'
			})
		});
		expect(loadSettings(s, 'p1')).toEqual(DEFAULT_SETTINGS);
	});
});
