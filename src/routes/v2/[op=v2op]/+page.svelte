<script lang="ts">
	import { untrack } from 'svelte';

	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import BackButton from '#lib/v2/components/BackButton.svelte';
	import { app } from '#lib/v2/app.svelte.ts';
	import LimitPicker from '#lib/v2/components/LimitPicker.svelte';
	import TablePicker from '#lib/v2/components/TablePicker.svelte';
	import { factorRange, isOperation, type Operation } from '#lib/v2/facts.ts';
	import { recommendedNextTable } from '#lib/v2/progress.ts';
	import type { SessionMode } from '#lib/v2/session.ts';
	import { sessionUrl } from '#lib/v2/session-url.ts';
	import type { Limit } from '#lib/v2/settings.ts';
	import { loadOperationState } from '#lib/v2/storage.ts';

	const TITLES: Record<Operation, string> = {
		multiplication: 'Gange',
		division: 'Dele',
		'big-multiplication': 'Den store gangetabellen'
	};

	type ModeKind = SessionMode['kind'];

	const SUBTITLES: Record<ModeKind, string> = {
		path: 'Appen velger regnestykkene for deg',
		tables: 'Du velger hvilke tabeller du vil øve på'
	};

	// The v2op matcher guarantees a valid slug; the guard only narrows the type
	const op = $derived(isOperation(page.params.op) ? page.params.op : null);
	const range = $derived(op ? factorRange(op) : null);

	// The start screen edits copies; the settings are saved when the session starts
	let modeKind = $state.raw<ModeKind>('path');
	let limit = $state.raw<Limit>(app.settings.defaultLimit);

	// The component is reused across /v2/multiplication → /v2/division: the
	// selection is an overridable derived, so it resets when `op` changes and
	// the picker edits it in between. The stored value is read once per op.
	let tables = $derived(op ? untrack(() => app.settings.lastTables[op] ?? []) : []);

	const canStart = $derived(modeKind === 'path' || tables.length > 0);

	// Lazy: only read from storage when the picker is on screen
	const recommended = $derived(
		op && app.profile
			? recommendedNextTable(op, loadOperationState(app.storage, app.profile.id, op).records)
			: null
	);

	function start() {
		if (!op || !canStart) return;
		if (modeKind === 'tables') {
			app.updateSettings({
				defaultLimit: limit,
				lastTables: { ...app.settings.lastTables, [op]: tables }
			});
			goto(sessionUrl(op, { mode: { kind: 'tables', tables }, limit }));
		} else {
			app.updateSettings({ defaultLimit: limit });
			goto(sessionUrl(op, { mode: { kind: 'path' }, limit }));
		}
	}

	const selected = 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50';
</script>

<svelte:head>
	<title>{op ? `${TITLES[op]} · mattematte.no` : 'mattematte.no'}</title>
</svelte:head>

<BackButton url="/v2" />

{#if op && range}
	<div class="max-h-svh w-full max-w-sm overflow-y-auto pt-12 pb-3 roomy:py-0">
		<h1 class="text-center text-2xl font-extrabold">{TITLES[op]}</h1>
		<p class="mt-1 mb-3 text-center text-sm font-semibold text-slate-500">
			{SUBTITLES[modeKind]}
		</p>

		<div class="grid grid-cols-2 gap-2" role="group" aria-label="Hvordan vil du øve?">
			<button
				type="button"
				class="btn btn-white py-2 {modeKind === 'path' ? selected : ''}"
				aria-pressed={modeKind === 'path'}
				onclick={() => (modeKind = 'path')}>Øv</button
			>
			<button
				type="button"
				class="btn btn-white py-2 {modeKind === 'tables' ? selected : ''}"
				aria-pressed={modeKind === 'tables'}
				onclick={() => (modeKind = 'tables')}>Velg selv</button
			>
		</div>

		{#if modeKind === 'tables'}
			<div class="mt-3">
				<TablePicker bind:tables {range} {recommended} />
			</div>
		{/if}

		<div class="mt-3">
			<LimitPicker bind:value={limit} />
		</div>

		<button
			type="button"
			class="btn btn-primary mt-3 w-full py-3 text-xl"
			disabled={!canStart}
			onclick={start}>Start</button
		>
	</div>
{/if}
