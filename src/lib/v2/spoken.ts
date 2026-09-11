// Spoken Norwegian for screen readers. Without this "6 · 8" is read as "6 midtpunkt 8"
// and a new task is never announced at all.

import type { FactDisplay } from './facts';
import type { Phase } from './session';

/** "6 ganger 8", "48 delt på 6"; with the answer: "6 ganger 8 er 48". */
export function spokenFact(display: FactDisplay, withAnswer = false): string {
	const op = display.symbol === ':' ? 'delt på' : 'ganger';
	const base = `${display.left} ${op} ${display.right}`;
	return withAnswer ? `${base} er ${display.answer}` : base;
}

/** Reads a worked line or hint aloud: "5 · 8 er 40" → "5 ganger 8 er 40", "120 + 1 = ?" → "120 pluss 1 er hva". */
export function spokenText(text: string): string {
	return text
		.replace(/\s[·×]\s/g, ' ganger ')
		.replace(/\s:\s/g, ' delt på ')
		.replace(/\s\+\s/g, ' pluss ')
		.replace(/\s−\s|\s-\s/g, ' minus ')
		.replace(/\s=\s\?/g, ' er hva')
		.replace(/\s=\s/g, ' er ');
}

export interface AnnouncementContext {
	feedbackText: string;
	/** the strategy's worked line, for the intro */
	worked: string;
	/** the big table is introduced step by step instead of shown worked */
	guided: boolean;
}

/** One polite live-region sentence per session phase. Empty when nothing should be said. */
export function announcementFor(
	phase: Phase,
	display: FactDisplay | null,
	ctx: AnnouncementContext
): string {
	if (!display) return phase === 'feedback' ? ctx.feedbackText : '';
	switch (phase) {
		case 'intro-show':
			return ctx.guided
				? `Nytt regnestykke: ${spokenFact(display)}. Vi regner det ut steg for steg.`
				: `Nytt regnestykke: ${spokenFact(display, true)}. ${spokenText(ctx.worked)}.`;
		case 'intro-copy':
		case 'error-copy':
			return `Nå svarer du: hva er ${spokenFact(display)}?`;
		case 'drill':
			return `Hva er ${spokenFact(display)}?`;
		case 'feedback':
			return ctx.feedbackText;
		case 'error-model':
			// Nothing moves on its own here: say how to continue
			return `${ctx.feedbackText} ${spokenFact(display, true)}. Trykk for å gå videre.`;
		default:
			return '';
	}
}
