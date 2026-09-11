<script lang="ts">
	import { page } from '$app/state';

	import { app } from '#lib/v2/app.svelte.ts';
	import Session from '#lib/v2/components/Session.svelte';
	import { isOperation, type Operation } from '#lib/v2/facts.ts';
	import { parseSessionParams } from '#lib/v2/session-url.ts';
	import { loadOperationState, saveOperationState, SCHEMA_VERSION } from '#lib/v2/storage.ts';

	const TITLES: Record<Operation, string> = {
		multiplication: 'Gange',
		division: 'Dele',
		'big-multiplication': 'Den store gangetabellen'
	};

	const op = $derived(isOperation(page.params.op) ? page.params.op : null);
	const title = $derived(op ? TITLES[op] : '');
	const profile = $derived(app.profile);

	const config = $derived(
		op
			? parseSessionParams(
					new URLSearchParams(page.url.search),
					op,
					app.settings.answerMode,
					app.settings.defaultLimit
				)
			: null
	);

	// Bumped by "En gang til" so the session remounts with freshly loaded records
	let runId = $state(0);
</script>

<svelte:head>
	<title>{op ? `Øver: ${title} · mattematte.no` : 'mattematte.no'}</title>
</svelte:head>

<h1 class="sr-only">Øvingsøkt: {title}</h1>

{#if op && profile && config}
	{#key page.url.href + runId}
		{@const profileId = profile.id}
		{@const initial = loadOperationState(app.storage, profileId, op)}
		<Session
			{config}
			{initial}
			persist={(records, itemCounter) =>
				saveOperationState(app.storage, profileId, op, {
					v: SCHEMA_VERSION,
					records,
					itemCounter
				})}
			backUrl="/v2/{op}"
			onrestart={() => runId++}
		/>
	{/key}
{/if}
