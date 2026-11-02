<script lang="ts">
	import type { FactDisplay } from '#lib/facts.ts';
	import { spokenFact, spokenText } from '#lib/spoken.ts';
	import type { Strategy } from '#lib/strategies.ts';

	let { text, display, strategy }: { text: string; display: FactDisplay; strategy: Strategy } =
		$props();

	const symbol = $derived(display.symbol === '×' ? '·' : ':');
</script>

<!-- While this card is up it is the only thing on screen, in the task's place, so the fact is
	 set as large as the task was. The derivation is a title in words and one calculation per
	 line, so digits never crowd each other. The session's live region already announces the
	 fact; the sr-only twins are for reading at leisure, so "·" is never read as "midtpunkt". -->
<div
	class="relative flex w-full max-w-sm flex-col items-center gap-2 rounded-3xl border-2 border-rose-200 bg-rose-50 px-6 py-6 text-center text-rose-800 shadow-xs"
>
	<div class="text-sm font-bold">{text}</div>
	<div class="text-4xl font-extrabold tracking-wide tabular-nums sm:text-5xl" translate="no">
		<span aria-hidden="true"
			>{display.left} <span class="text-rose-400">{symbol}</span>
			{display.right} <span class="text-rose-400">=</span>
			{display.answer}</span
		>
		<span class="sr-only">{spokenFact(display, true)}</span>
	</div>
	<div class="mt-1 flex flex-col items-center gap-0.5" translate="no">
		<div class="text-sm font-semibold text-rose-600" aria-hidden="true">{strategy.title}</div>
		{#each strategy.steps as step, index (index)}
			<div class="text-xl font-bold text-rose-700 tabular-nums" aria-hidden="true">{step}</div>
		{/each}
		<span class="sr-only">{spokenText(strategy.worked)}</span>
	</div>
	<!-- After a couple of seconds a hand taps the card: the only visible cue that nothing moves
		 on its own. The live region already told screen readers to tap. -->
	<span class="hand absolute -right-2 -bottom-3 text-4xl select-none" aria-hidden="true">👆</span>
</div>

<style>
	.hand {
		opacity: 0;
		animation:
			appear 300ms ease-out 2500ms forwards,
			tap 1100ms ease-in-out 2500ms infinite;
	}
	@keyframes appear {
		to {
			opacity: 1;
		}
	}
	@keyframes tap {
		0%,
		100% {
			transform: translate(0, 0) rotate(-10deg);
		}
		40% {
			transform: translate(-6px, -8px) rotate(-10deg);
		}
		55% {
			transform: translate(-6px, -8px) rotate(-10deg) scale(0.9);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.hand {
			animation: appear 300ms ease-out 2500ms forwards;
		}
	}
</style>
