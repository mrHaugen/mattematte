import { describe, expect, it } from 'vitest';

import { correctMessages, encouragingFeedback, nearlyMessages, randomMessage } from './messages';
import { seededRng } from './rng';

describe('messages', () => {
	it('randomMessage picks from the list', () => {
		const rng = seededRng(8);
		for (let i = 0; i < 50; i++)
			expect(correctMessages).toContain(randomMessage(correctMessages, rng));
	});

	it('never uses the word "feil"', () => {
		for (const m of [...correctMessages, ...encouragingFeedback, ...nearlyMessages]) {
			expect(m.toLowerCase()).not.toContain('feil');
		}
	});
});
