<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import BackButton from '#lib/components/BackButton.svelte';
	import { app } from '#lib/v2/app.svelte.ts';
	import LimitPicker from '#lib/v2/components/LimitPicker.svelte';
	import { isOperation, type Operation } from '#lib/v2/facts.ts';
	import { sessionUrl } from '#lib/v2/session-url.ts';
	import type { Limit } from '#lib/v2/settings.ts';

	const TITLES: Record<Operation, string> = {
		multiplication: 'Gange',
		division: 'Dele',
		'big-multiplication': 'Den store gangetabellen'
	};

	// The v2op matcher guarantees a valid slug; the guard only narrows the type
	const op = $derived(isOperation(page.params.op) ? page.params.op : null);

	// The start screen edits a copy; the setting is saved when the session starts
	let limit = $state.raw<Limit>(app.settings.defaultLimit);

	function start() {
		if (!op) return;
		app.updateSettings({ defaultLimit: limit });
		goto(sessionUrl(op, { mode: { kind: 'path' }, limit }));
	}
</script>

<BackButton url="/v2" />

{#if op}
	<div class="w-full max-w-sm">
		<h1 class="text-center text-2xl font-extrabold">{TITLES[op]}</h1>
		<p class="mt-1 mb-6 text-center text-sm font-semibold text-slate-400">
			Øv: appen velger regnestykkene for deg
		</p>

		<LimitPicker bind:value={limit} />

		<button type="button" class="btn btn-primary mt-6 w-full py-3 text-xl" onclick={start}
			>Start</button
		>
	</div>
{/if}
