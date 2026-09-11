<script lang="ts">
	import { onMount, tick } from 'svelte';

	import BackButton from '#lib/v2/components/BackButton.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import AnswerChoices from '#lib/v2/components/AnswerChoices.svelte';
	import BigIntro from '#lib/v2/components/BigIntro.svelte';
	import ErrorModel from '#lib/v2/components/ErrorModel.svelte';
	import FactPrompt from '#lib/v2/components/FactPrompt.svelte';
	import HintPanel from '#lib/v2/components/HintPanel.svelte';
	import IntroCard from '#lib/v2/components/IntroCard.svelte';
	import Numpad from '#lib/v2/components/Numpad.svelte';
	import SessionHud from '#lib/v2/components/SessionHud.svelte';
	import Summary from '#lib/v2/components/Summary.svelte';
	import type { FactId } from '#lib/v2/facts.ts';
	import type { FactRecord } from '#lib/v2/mastery.ts';
	import { mathRandomRng } from '#lib/v2/rng.ts';
	import {
		createSession,
		reduce,
		type SessionConfig,
		type SessionEvent,
		type SessionState
	} from '#lib/v2/session.ts';
	import { announcementFor } from '#lib/v2/spoken.ts';
	import { hintStepsFor, strategyFor } from '#lib/v2/strategies.ts';

	let {
		config,
		initial,
		persist,
		backUrl,
		onrestart
	}: {
		config: SessionConfig;
		initial: { records: Record<FactId, FactRecord>; itemCounter: number };
		persist: (records: Record<FactId, FactRecord>, itemCounter: number) => void;
		backUrl: string;
		onrestart: () => void;
	} = $props();

	// A session is bound to its config; the parent remounts this component for a new one.
	// svelte-ignore state_referenced_locally
	let session = $state.raw(createSession(config, initial.records, initial.itemCounter));

	function dispatch(event: SessionEvent) {
		const next = reduce(session, event, { rng: mathRandomRng });
		if (next.records !== session.records || next.itemCounter !== session.itemCounter) {
			persist(next.records, next.itemCounter);
		}
		// A fresh prompt starts with an empty numpad; the typed answer stays visible through
		// the feedback toast (promptKey is null there, so it is not a new prompt).
		const nextPrompt = promptKeyOf(next);
		if (nextPrompt !== null && nextPrompt !== promptKeyOf(session)) {
			typed = '';
			firstKeyAt = 0;
		}
		const moved = next.phase !== session.phase || next.item?.index !== session.item?.index;
		session = next;
		if (moved) void refocus(next);
	}

	// ---- focus: a phase change often removes the focused element (the answer buttons
	// swapped for the numpad, the intro card for the drill), and focus falls back to <body>.
	// Keyboard and switch users would then have to tab in from the top for every item, so
	// focus is put back inside the session, but only if it really was lost.
	let container: HTMLDivElement | undefined = $state();

	function focusTarget(state: SessionState): HTMLElement | null {
		if (!container || !state.item) return null;
		switch (state.phase) {
			case 'intro-show':
				// IntroCard's "Jeg er klar", or the first answer of the big-table wizard
				return container.querySelector<HTMLElement>('[data-autofocus], [data-answers] button');
			case 'intro-copy':
			case 'drill':
			case 'error-copy':
				// The numpad listens on window: focus no key, or Space would press it
				return state.item.input === 'numpad'
					? container
					: container.querySelector<HTMLElement>('[data-answers] button');
			case 'error-model':
				// The task is covered, so the pressed answer is gone; Enter on the dismiss
				// layer uncovers it
				return container.querySelector<HTMLElement>('[data-dismiss]');
			default:
				// feedback: nothing to act on; the summary focuses its own headline
				return null;
		}
	}

	async function refocus(state: SessionState) {
		await tick();
		// A later dispatch owns focus now
		if (session !== state) return;
		const active = document.activeElement;
		if (active !== null && active !== document.body) return;
		focusTarget(state)?.focus();
	}

	const phase = $derived(session.phase);
	const item = $derived(session.item);
	const strategy = $derived(item ? strategyFor(item.fact, item.display) : null);
	const hintSteps = $derived(item ? hintStepsFor(item.fact, item.display) : []);

	// One polite sentence per phase: the task, the copy, the feedback, the modelled fact
	const announcement = $derived(
		announcementFor(phase, item?.display ?? null, {
			feedbackText: session.feedbackText,
			worked: strategy?.worked ?? '',
			guided: config.op === 'big-multiplication'
		})
	);

	// ---- clock ----
	// svelte-ignore state_referenced_locally
	let remaining = $state(config.limit.kind === 'time' ? config.limit.seconds : 0);

	onMount(() => {
		dispatch({ type: 'start', at: Date.now() });
		if (config.limit.kind !== 'time') return;
		const interval = setInterval(() => {
			remaining = Math.max(0, remaining - 1);
			if (remaining === 0) {
				clearInterval(interval);
				dispatch({ type: 'timeUp', at: Date.now() });
			}
		}, 1000);
		return () => clearInterval(interval);
	});

	// ---- think time: measured from the moment a prompt the child must answer appears ----
	// Buttons: until the answer is chosen. Numpad: until the first digit (retrieval latency,
	// not typing speed).
	let taskStartTime = 0;
	let firstKeyAt = 0;
	let typed = $state('');

	function promptKeyOf(state: SessionState): string | null {
		const { phase, item } = state;
		return phase === 'intro-copy' || phase === 'drill' || phase === 'error-copy'
			? `${phase}:${item?.index ?? -1}`
			: null;
	}
	const promptKey = $derived(promptKeyOf(session));
	$effect(() => {
		if (promptKey !== null) taskStartTime = Date.now();
	});

	function firstKey() {
		if (firstKeyAt === 0) firstKeyAt = Date.now();
	}

	function answer(value: number) {
		const now = Date.now();
		const end = item?.input === 'numpad' && firstKeyAt > 0 ? firstKeyAt : now;
		dispatch({ type: 'answer', value, thinkMs: end - taskStartTime, at: now });
	}

	function dismissModel() {
		dispatch({ type: 'continue', at: Date.now() });
	}

	// Any key uncovers the task too. Enter and Space are swallowed so the focused dismiss
	// layer is not clicked a second time.
	function onkeydown(event: KeyboardEvent) {
		if (phase !== 'error-model') return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.key === 'Tab' || event.key === 'Shift') return;
		if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
		dismissModel();
	}

	// ---- the feedback toast auto-continues; the modelled fact waits for a tap or a key ----
	$effect(() => {
		if (phase !== 'feedback') return;
		const timeout = setTimeout(() => dispatch({ type: 'continue', at: Date.now() }), 550);
		return () => clearTimeout(timeout);
	});

	// The answer buttons pop in afresh per item, and again for the copy after an error.
	const choicesKey = $derived(
		item ? `${item.index}:${item.errored && phase !== 'error-model' ? 'copy' : 'main'}` : ''
	);
	const inert = $derived(phase === 'feedback');
	const answering = $derived(
		phase === 'intro-copy' || phase === 'drill' || phase === 'error-copy' || phase === 'feedback'
	);
</script>

<svelte:window {onkeydown} />

{#if phase === 'summary'}
	<BackButton url={backUrl} />
	<Summary {session} {backUrl} {onrestart} />
{:else}
	<div class="relative w-full max-w-sm outline-none" tabindex="-1" bind:this={container}>
		<div class="sr-only" aria-live="polite">{announcement}</div>

		{#if phase === 'error-model'}
			<!-- Cover-Copy-Compare: a tap anywhere (or any key) covers the modelled fact and
				 brings the task back without its answer, for the child to reproduce. -->
			<button
				type="button"
				class="fixed inset-0 z-30 cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-rose-200 focus-visible:ring-inset"
				data-dismiss
				aria-label="Gå videre"
				onclick={dismissModel}
			></button>
		{/if}

		{#if phase === 'feedback'}
			<div class="absolute top-full left-1/2 z-20 mt-6 w-max -translate-x-1/2">
				<Modal resultat={session.feedbackText} answerIsCorrect={true} />
			</div>
		{/if}

		<div class="flex min-h-[280px] flex-col items-center">
			{#if item && phase === 'intro-show' && config.op === 'big-multiplication'}
				<!-- The big table is introduced step by step; finishing the wizard counts as the copy -->
				{#key item.index}
					<BigIntro
						fact={item.fact}
						onfinished={() => dispatch({ type: 'introDone', at: Date.now() })}
					/>
				{/key}
			{:else if item && strategy && phase === 'intro-show'}
				<IntroCard
					display={item.display}
					{strategy}
					note={session.feedbackText}
					onready={() => dispatch({ type: 'ready' })}
				/>
			{:else if item && strategy && phase === 'error-model'}
				<!-- The modelled fact is the only thing on screen ("see"); the task and the
					 answers return, without the answer, when the child taps ("cover", "copy") -->
				<ErrorModel text={session.feedbackText} display={item.display} {strategy} />
			{:else if item}
				<div class="pb-8">
					<FactPrompt
						display={item.display}
						typed={item.input === 'numpad' && answering ? typed : null}
					/>
				</div>
				{#if item.input === 'numpad'}
					<Numpad bind:value={typed} disabled={inert} onsubmit={answer} onfirstkey={firstKey} />
				{:else if item.alternatives}
					<AnswerChoices
						alternatives={item.alternatives}
						answer={item.display.answer}
						resetKey={choicesKey}
						disabled={inert}
						onselect={answer}
					/>
				{/if}
				{#if phase === 'drill'}
					<div class="mt-6 w-full">
						<HintPanel
							steps={hintSteps}
							revealed={item.hintLevel}
							onreveal={() => dispatch({ type: 'hint', at: Date.now() })}
						/>
					</div>
				{/if}
			{/if}
		</div>

		<SessionHud
			{backUrl}
			limit={config.limit}
			{remaining}
			itemsDone={session.stats.itemsDone}
			correct={session.stats.correctFirstTry}
		/>
	</div>
{/if}
