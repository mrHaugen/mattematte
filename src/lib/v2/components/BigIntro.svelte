<script lang="ts">
	import { onDestroy } from 'svelte';

	import AnswerButton from '#lib/components/AnswerButton.svelte';
	import { generateGuidedSteps, type GuidedStep, type PromptPart } from '#lib/components/utils.ts';
	import type { Fact } from '#lib/v2/facts.ts';
	import { nearlyMessages, randomMessage } from '#lib/v2/messages.ts';
	import { mathRandomRng, shuffle } from '#lib/v2/rng.ts';

	let {
		fact,
		onfinished,
		onstep
	}: {
		fact: Fact;
		/** the completion card has been shown; the parent moves on */
		onfinished: () => void;
		/** one tap on a step (for future stats) */
		onstep?: (correct: boolean) => void;
	} = $props();

	// The parent keys this component on the item, so the steps are fixed for its lifetime.
	// svelte-ignore state_referenced_locally
	let steps: GuidedStep[] = $state.raw(generateGuidedSteps(fact.a, fact.b));
	let stepIndex = $state(0);
	let completed = $state(false);
	/** 'correct': short pause before the next step; 'modelling': the answer is shown and pointed at */
	let pause: 'none' | 'correct' | 'modelling' = $state('none');
	let note = $state('');
	/** bumps whenever the buttons should pop in afresh (new step, or a new try) */
	let attempt = $state(0);

	const step: GuidedStep = $derived(steps[stepIndex]);
	const tensA = $derived(Math.floor(fact.a / 10));
	const lastDigitA = $derived(fact.a % 10);
	const tensB = $derived(Math.floor(fact.b / 10));
	const lastDigitB = $derived(fact.b % 10);

	let timeout: ReturnType<typeof setTimeout> | undefined;
	function later(ms: number, fn: () => void) {
		clearTimeout(timeout);
		timeout = setTimeout(fn, ms);
	}
	onDestroy(() => clearTimeout(timeout));

	function pick(alternative: number) {
		if (pause !== 'none') return;
		const correct = alternative === step.answer;
		onstep?.(correct);

		if (!correct) {
			// Model the step: show the value, ring the right button, then let the child copy it
			pause = 'modelling';
			note = randomMessage(nearlyMessages, mathRandomRng);
			later(1500, () => {
				steps = steps.map((s, i) =>
					i === stepIndex ? { ...s, alternatives: shuffle(s.alternatives, mathRandomRng) } : s
				);
				attempt++;
				note = '';
				pause = 'none';
			});
			return;
		}

		pause = 'correct';
		note = '';
		if (stepIndex === steps.length - 1) {
			completed = true;
			later(1100, onfinished);
			return;
		}
		later(550, () => {
			stepIndex++;
			attempt++;
			pause = 'none';
		});
	}

	/** v1's steps are written with ×; the child reads · everywhere in v2 */
	const dot = (text: string) => text.replace(/×/g, '·');

	function partClass(color: PromptPart['color']) {
		if (color === 'a') return 'text-violet-500';
		if (color === 'b') return 'text-amber-500';
		if (color === 'result') return 'text-emerald-600';
		return '';
	}
</script>

<div class="flex flex-col items-center gap-4" translate="no">
	<!-- The task itself, with the digits used in the current step colored like the step -->
	<div class="pb-4 text-5xl font-extrabold tracking-wide sm:text-6xl">
		<span class={!completed && step.highlightA === 'full' ? 'text-violet-500' : ''}
			>{tensA}<span class={!completed && step.highlightA === 'last' ? 'text-violet-500' : ''}
				>{lastDigitA}</span
			></span
		>
		<span class="text-slate-400">·</span>
		<span
			>{tensB}<span class={!completed && step.highlightB === 'last' ? 'text-amber-500' : ''}
				>{lastDigitB}</span
			></span
		>
	</div>

	{#if completed}
		<div class="completion flex flex-col items-center gap-3">
			<div class="flex items-center gap-1.5" aria-hidden="true">
				{#each steps, index (index)}
					<span class="h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
				{/each}
			</div>
			<div class="card flex flex-col items-center px-8 py-5">
				<div class="text-4xl" aria-hidden="true">🎉</div>
				<div class="mt-2 text-3xl font-extrabold text-emerald-600">
					{fact.a} · {fact.b} = {fact.product}
				</div>
				<div class="mt-1 text-sm font-semibold text-slate-400">Alle steg fullført!</div>
			</div>
		</div>
	{:else}
		<div class="flex items-center gap-1.5" aria-label="Steg {stepIndex + 1} av {steps.length}">
			{#each steps, index (index)}
				<span
					class="h-2.5 w-2.5 rounded-full {index < stepIndex
						? 'bg-emerald-400'
						: index === stepIndex
							? 'bg-violet-400'
							: 'bg-slate-200'}"
				></span>
			{/each}
		</div>

		{#if stepIndex > 0}
			<div class="flex flex-col items-center gap-0.5 text-sm font-semibold text-slate-400">
				{#each steps.slice(0, stepIndex) as done (done.prompt)}
					<div>{dot(done.prompt)} = <span class="text-emerald-600">{done.answer}</span></div>
				{/each}
			</div>
		{/if}

		<div class="card px-6 py-4 text-center">
			<div class="text-xs font-bold tracking-wide text-slate-400 uppercase">{step.title}</div>
			<div class="mt-1 text-3xl font-extrabold">
				{#each step.parts as part, index (index)}<span class={partClass(part.color)}
						>{dot(part.text)}</span
					>{/each}
				=
				{#if pause === 'none'}?{:else}<span class="text-emerald-600">{step.answer}</span>{/if}
			</div>
		</div>

		<!-- Gentle line while a missed step is modelled ("Nesten! 13 + 7 = 20"), like ErrorModel -->
		<div class="min-h-6 text-sm font-semibold text-amber-700" aria-live="polite">
			{#if pause === 'modelling'}{note} {dot(step.prompt)} = {step.answer}{/if}
		</div>

		<div class="flex justify-center gap-4 text-center text-xl" inert={pause !== 'none'}>
			{#each step.alternatives as alternative, index (`${attempt}-${index}`)}
				<AnswerButton
					{alternative}
					task={attempt}
					isCorrect={step.answer === alternative}
					highlight={pause === 'modelling' && alternative === step.answer}
					onselect={() => pick(alternative)}
				/>
			{/each}
		</div>
	{/if}
</div>

<style>
	.completion {
		animation: pop-in 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	@keyframes pop-in {
		from {
			transform: scale(0.5);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.completion {
			animation: none;
		}
	}
</style>
