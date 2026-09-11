// Shared words and colours for the four fact statuses (progress grid, legend, detail card).

import type { Status } from '#lib/v2/mastery.ts';

export const STATUSES: readonly Status[] = ['new', 'introducing', 'learning', 'known'];

export const STATUS_LABEL: Record<Status, string> = {
	new: 'ikke begynt',
	introducing: 'nytt',
	learning: 'øver',
	known: 'kan'
};

/** Cell / dot background */
export const STATUS_BG: Record<Status, string> = {
	new: 'bg-slate-200',
	introducing: 'bg-amber-200',
	learning: 'bg-amber-400',
	known: 'bg-emerald-500'
};

/** Pill background + text */
export const STATUS_PILL: Record<Status, string> = {
	new: 'bg-slate-200 text-slate-600',
	introducing: 'bg-amber-200 text-amber-800',
	learning: 'bg-amber-400 text-amber-950',
	known: 'bg-emerald-500 text-white'
};
