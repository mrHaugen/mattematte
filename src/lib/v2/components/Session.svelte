<script lang="ts">
	import { onMount } from 'svelte';

	import BackButton from '#lib/components/BackButton.svelte';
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
		session = next;
	}

	const phase = $derived(session.phase);
	const item = $derived(session.item);
	const strategy = $derived(item ? strategyFor(item.fact, item.display) : null);
	const hintSteps = $derived(item ? hintStepsFor(item.fact, item.display) : []);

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

	// ---- auto-continue after the toast (550 ms) and the modelled fact (1500 ms) ----
	$effect(() => {
		if (phase !== 'feedback' && phase !== 'error-model') return;
		const delay = phase === 'feedback' ? 550 : 1500;
		const timeout = setTimeout(() => dispatch({ type: 'continue', at: Date.now() }), delay);
		return () => clearTimeout(timeout);
	});

	// The answer buttons pop in afresh per item, and again for the copy after an error.
	const choicesKey = $derived(
		item ? `${item.index}:${item.errored && phase !== 'error-model' ? 'copy' : 'main'}` : ''
	);
	const choicesInert = $derived(phase === 'feedback' || phase === 'error-model');
	const answering = $derived(
		phase === 'intro-copy' || phase === 'drill' || phase === 'error-copy' || phase === 'feedback'
	);
</script>

{#if phase === 'summary'}
	<BackButton url={backUrl} />
	<Summary {session} {backUrl} {onrestart} />
{:else}
	<div class="relative w-full max-w-sm">
		<div class="sr-only" aria-live="polite">{session.feedbackText}</div>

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
			{:else if item}
				<div class="pb-8">
					<FactPrompt
						display={item.display}
						withAnswer={phase === 'error-model'}
						typed={item.input === 'numpad' && answering ? typed : null}
					/>
				</div>
				{#if item.input === 'numpad'}
					<Numpad
						bind:value={typed}
						disabled={choicesInert}
						onsubmit={answer}
						onfirstkey={firstKey}
					/>
				{:else if item.alternatives}
					<AnswerChoices
						alternatives={item.alternatives}
						answer={item.display.answer}
						resetKey={choicesKey}
						highlight={phase === 'error-model'}
						disabled={choicesInert}
						onselect={answer}
					/>
				{/if}
				{#if phase === 'error-model' && strategy}
					<div class="mt-6">
						<ErrorModel
							text={session.feedbackText}
							display={item.display}
							worked={strategy.worked}
						/>
					</div>
				{:else if phase === 'drill'}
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
