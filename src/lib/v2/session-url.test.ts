import { describe, expect, it } from 'vitest';

import { parseLimit, parseSessionParams, parseTables, sessionUrl } from './session-url';

const p = (q: string) => new URLSearchParams(q);

describe('parseSessionParams', () => {
	it('defaults to the path and a 2-minute timed session', () => {
		expect(parseSessionParams(p(''), 'multiplication', 'auto')).toEqual({
			op: 'multiplication',
			mode: { kind: 'path' },
			limit: { kind: 'time', seconds: 120 },
			answerMode: 'auto'
		});
	});

	it('parses tables, dropping garbage and out-of-range values', () => {
		const c = parseSessionParams(p('mode=tables&t=7,abc,99,3,3,10'), 'multiplication', 'auto');
		expect(c.mode).toEqual({ kind: 'tables', tables: [3, 7, 10] });
	});

	it('falls back to the path when no valid table is given', () => {
		expect(parseSessionParams(p('mode=tables&t='), 'multiplication', 'auto').mode).toEqual({
			kind: 'path'
		});
		expect(parseSessionParams(p('mode=tables&t=3'), 'big-multiplication', 'auto').mode).toEqual({
			kind: 'path'
		});
	});

	it('parses time in minutes and count in items', () => {
		expect(parseLimit('time', '0.5', { kind: 'count', items: 1 })).toEqual({
			kind: 'time',
			seconds: 30
		});
		expect(parseLimit('count', '20', { kind: 'time', seconds: 1 })).toEqual({
			kind: 'count',
			items: 20
		});
		expect(parseLimit('count', '-3', { kind: 'time', seconds: 1 })).toEqual({
			kind: 'time',
			seconds: 1
		});
		expect(parseLimit('bogus', '5', { kind: 'time', seconds: 1 })).toEqual({
			kind: 'time',
			seconds: 1
		});
	});

	it('uses the fallback limit from settings', () => {
		const c = parseSessionParams(p(''), 'division', 'numpad', { kind: 'count', items: 10 });
		expect(c.limit).toEqual({ kind: 'count', items: 10 });
		expect(c.answerMode).toBe('numpad');
	});
});

describe('sessionUrl', () => {
	it('round-trips through parseSessionParams', () => {
		const url = sessionUrl('multiplication', {
			mode: { kind: 'tables', tables: [3, 7, 10] },
			limit: { kind: 'count', items: 20 }
		});
		expect(url).toBe('/v2/multiplication/okt?mode=tables&t=3%2C7%2C10&limit=count&n=20');
		const params = new URL(url, 'http://x').searchParams;
		expect(parseSessionParams(params, 'multiplication', 'auto')).toMatchObject({
			mode: { kind: 'tables', tables: [3, 7, 10] },
			limit: { kind: 'count', items: 20 }
		});
	});

	it('writes time in minutes', () => {
		expect(
			sessionUrl('division', { mode: { kind: 'path' }, limit: { kind: 'time', seconds: 30 } })
		).toBe('/v2/division/okt?mode=path&limit=time&n=0.5');
	});

	it('parseTables sorts and dedupes', () => {
		expect(parseTables('big-multiplication', '19,11,11,5')).toEqual([11, 19]);
	});
});
