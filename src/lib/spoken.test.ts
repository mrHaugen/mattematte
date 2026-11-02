import { describe, expect, it } from 'vitest';

import type { FactDisplay } from './facts';
import { announcementFor, spokenFact, spokenText } from './spoken';

const mul: FactDisplay = { left: 6, right: 8, symbol: '×', answer: 48, text: '6 × 8' };
const div: FactDisplay = { left: 48, right: 6, symbol: ':', answer: 8, text: '48 : 6' };
const ctx = { feedbackText: 'Nesten!', worked: '5 · 8 er 40, pluss 8 er 48', guided: false };

describe('spokenFact', () => {
	it('reads multiplication and division as words', () => {
		expect(spokenFact(mul)).toBe('6 ganger 8');
		expect(spokenFact(div)).toBe('48 delt på 6');
		expect(spokenFact(mul, true)).toBe('6 ganger 8 er 48');
		expect(spokenFact(div, true)).toBe('48 delt på 6 er 8');
	});
});

describe('spokenText', () => {
	it('replaces every math glyph a child sees', () => {
		expect(spokenText('5 · 8 er 40, pluss 8 er 48')).toBe('5 ganger 8 er 40, pluss 8 er 48');
		expect(spokenText('120 + 1 = ?')).toBe('120 pluss 1 er hva');
		expect(spokenText('Tenk: 7 · ? = 21')).toBe('Tenk: 7 ganger ? er 21');
		expect(spokenText('3 · 7 = 21, så 21 : 7 = 3')).toBe('3 ganger 7 er 21, så 21 delt på 7 er 3');
		expect(spokenText('10 · 9 minus 9')).not.toMatch(/[·×:=]/);
	});
});

describe('announcementFor', () => {
	it('announces the task, the copy, the modelled fact and the feedback', () => {
		expect(announcementFor('drill', mul, ctx)).toBe('Hva er 6 ganger 8?');
		expect(announcementFor('intro-copy', mul, ctx)).toBe('Nå svarer du: hva er 6 ganger 8?');
		expect(announcementFor('error-copy', div, ctx)).toBe('Nå svarer du: hva er 48 delt på 6?');
		expect(announcementFor('error-model', mul, ctx)).toBe(
			'Nesten! 6 ganger 8 er 48. Trykk for å gå videre.'
		);
		expect(announcementFor('feedback', mul, { ...ctx, feedbackText: 'Supert! 🌟' })).toBe(
			'Supert! 🌟'
		);
	});

	it('the intro reads the worked fact, or promises steps for the big table', () => {
		expect(announcementFor('intro-show', mul, ctx)).toBe(
			'Nytt regnestykke: 6 ganger 8 er 48. 5 ganger 8 er 40, pluss 8 er 48.'
		);
		const big: FactDisplay = { left: 13, right: 17, symbol: '×', answer: 221, text: '13 × 17' };
		expect(announcementFor('intro-show', big, { ...ctx, guided: true })).toBe(
			'Nytt regnestykke: 13 ganger 17. Vi regner det ut steg for steg.'
		);
	});

	it('says nothing when idle, in the summary, or without a task', () => {
		expect(announcementFor('idle', mul, ctx)).toBe('');
		expect(announcementFor('summary', mul, ctx)).toBe('');
		expect(announcementFor('drill', null, ctx)).toBe('');
	});
});
