// Feedback copy. Warm, never shaming. Copied from v1's Challenge.svelte so v1 stays untouched.

import type { Rng } from './rng';

export const encouragingFeedback = [
	'Fantastisk jobb! 👏',
	'Godt jobbet, superstjerne! 🌟',
	'Kjempebra jobbet! 🎉',
	'Du er fantastisk! 🌈',
	'Bravo! 👍',
	'Utrolig innsats! 💪',
	'Superb! 🎈',
	'Bra gjort! 🚀',
	'Utmerket! 🎊',
	'Fantastisk! 🌻',
	'Fortsett det gode arbeidet! 🌟',
	'Du klarte det! 🔥',
	'Utmerket jobb! 👌',
	'Du er en rockestjerne! 🎸',
	'Utmerket prestasjon! 🏆',
	'Bra gjort, kompis! 👏',
	'Bemerkelsesverdig innsats! 💯',
	'Du er rå! 🔥',
	'Spektakulært arbeid! 🌟',
	'Du er en stjerne! ⭐️',
	'Fantastisk jobb! 💫',
	'Imponerende! 😎',
	'Du gjør at det ser lett ut! 😊',
	'Du er en mester! 🏅',
	'Topp innsats! 🎖️'
];

export const correctMessages = [
	'Supert! 🌟',
	'Riktig! 🎉',
	'Du er flink! 😊',
	'Kjempebra! 💪',
	'Wow, så bra! 🤩',
	'Helt riktig! ✨',
	'Du klarte det! 🎈',
	'Knallbra! 🔥',
	'Superflink! ⭐',
	'Bra jobba! 👏',
	'Fantastisk! 🌈',
	'Du er rå! 😎',
	'Midt i blinken! 🎯',
	'Toppen! 🏆',
	'Ja, sånn ja! 🙌',
	'Du kan dette! 🧠',
	'Perfekt! 💯',
	'Så smart du er! 🦉',
	'Juhu, riktig! 🥳',
	'Strålende! ☀️',
	'Du er en stjerne! 🌟',
	'Rett på! 👌',
	'Genialt! 💡',
	'Rakettbra! 🚀',
	'Magisk! 🪄'
];

/** Shown together with the modelled fact ("Nesten! 7 × 8 = 56"). Never negative. */
export const nearlyMessages = [
	'Nesten!',
	'Nære på!',
	'Se her:',
	'Oi, sånn er det:',
	'Denne er lur:',
	'Husk denne:'
];

export function randomMessage(messages: readonly string[], rng: Rng): string {
	return messages[Math.floor(rng() * messages.length)];
}
