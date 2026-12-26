<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	import ConfettiOnClick from '#lib/components/ConfettiOnClick.svelte';
	import { encouragingFeedback, randomMessage } from '#lib/messages.ts';
	import { mathRandomRng } from '#lib/rng.ts';
	import { nearlyKnownIn, type SessionState } from '#lib/session.ts';

	let {
		session,
		backUrl,
		onrestart
	}: { session: SessionState; backUrl: string; onrestart: () => void } = $props();

	const headline = randomMessage(encouragingFeedback, mathRandomRng);
	// The confetti tip only makes sense when there is confetti to throw
	const confettiTip = Math.random() > 0.2;
	const proTip = $derived(
		confettiTip && !prefersReducedMotion.current
			? 'Pro tips: Trykk for å kaste konfetti 🥳'
			: 'Pro tips: Velg 2 minutter og øv mens du pusser tenner 🪥 🦷'
	);

	interface Tile {
		key: string;
		value: number;
		label: string;
		tone: string;
	}

	const tiles = $derived.by((): Tile[] => {
		const { stats, config } = session;
		const out: Tile[] = [
			{
				key: 'done',
				value: stats.itemsDone,
				label: 'oppgaver løst',
				tone: 'bg-emerald-50 text-emerald-600 [&>div:last-child]:text-emerald-700'
			}
		];
		if (config.limit.kind === 'time') {
			out.push({
				key: 'rate',
				value: Math.round(stats.correctFirstTry / (config.limit.seconds / 60)),
				label: 'riktige i minuttet',
				tone: 'bg-sky-50 text-sky-600 [&>div:last-child]:text-sky-700'
			});
		}
		out.push(
			{
				key: 'new',
				value: stats.newLearned.length,
				label: 'nye regnestykker lært',
				tone: 'bg-violet-50 text-violet-600 [&>div:last-child]:text-violet-700'
			},
			{
				key: 'nearly',
				value: nearlyKnownIn(session).length,
				label: 'nesten sikre',
				tone: 'bg-amber-50 text-amber-600 [&>div:last-child]:text-amber-700'
			}
		);
		return out;
	});

	// Like v1: keep the restart button out of reach for a moment so a tap that
	// was meant for an answer does not start a new session.
	let showRestart = $state(false);

	// The session (and whatever had focus in it) is gone: start reading from the headline
	function focusOnMount(element: HTMLElement) {
		element.focus();
	}
	onMount(() => {
		const timeout = setTimeout(() => (showRestart = true), 1000);
		return () => clearTimeout(timeout);
	});
</script>

<div class="card flex w-full max-w-sm flex-col items-center space-y-5 px-6 py-8">
	<h2 class="text-center text-2xl font-extrabold outline-none" tabindex="-1" {@attach focusOnMount}>
		{headline}
	</h2>
	<div class="grid w-full grid-cols-2 gap-3" translate="no">
		{#each tiles as tile, index (tile.key)}
			<div
				class="rounded-2xl px-3 py-4 text-center {tile.tone} {index === tiles.length - 1 &&
				tiles.length % 2 === 1
					? 'col-span-2'
					: ''}"
			>
				<div class="text-3xl font-extrabold">{tile.value}</div>
				<div class="text-xs font-semibold tracking-wide uppercase">{tile.label}</div>
			</div>
		{/each}
	</div>
	<button
		class="btn btn-primary z-10 w-full py-3 text-xl {showRestart ? '' : 'invisible'}"
		onclick={onrestart}
	>
		En gang til!
	</button>
	<a
		class="z-10 text-sm font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-slate-600"
		href={backUrl}
	>
		Tilbake
	</a>
	<div class="pt-2 text-center text-sm text-slate-500" aria-hidden="true">{proTip}</div>
</div>
{#if !prefersReducedMotion.current}
	<ConfettiOnClick />
{/if}
