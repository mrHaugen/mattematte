<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import BackButton from '#lib/components/BackButton.svelte';
	import { app } from '#lib/app.svelte.ts';
	import FactDetail from '#lib/components/FactDetail.svelte';
	import ProgressGrid from '#lib/components/ProgressGrid.svelte';
	import { isOperation, OPERATIONS, type FactId, type Operation } from '#lib/facts.ts';
	import { profileLabel } from '#lib/profiles.ts';
	import { gridFor, statusCounts, type ProgressCell } from '#lib/progress.ts';
	import { loadOperationState, resetOperation } from '#lib/storage.ts';

	const TAB_NAMES: Record<Operation, string> = {
		multiplication: 'Gange',
		division: 'Dele',
		'big-multiplication': 'Stor tabell'
	};

	// The tab lives in the URL so a link can be shared; unknown values fall back to Gange
	const op = $derived.by((): Operation => {
		const raw = page.url.searchParams.get('op') ?? undefined;
		return isOperation(raw) ? raw : 'multiplication';
	});

	/** Bumped after a reset so the state is read again from storage */
	let version = $state(0);
	let selectedId = $state<FactId | null>(null);
	let confirming = $state(false);

	const profile = $derived(app.profile);
	const opState = $derived.by(() => {
		void version;
		return profile ? loadOperationState(app.storage, profile.id, op) : null;
	});
	const grid = $derived(opState ? gridFor(op, opState.records) : []);
	const counts = $derived(opState ? statusCounts(op, opState.records) : null);
	const selectedCell = $derived(
		grid.flat().find((cell): cell is ProgressCell => cell.id === selectedId) ?? null
	);

	function setOp(next: Operation) {
		if (next === op) return;
		selectedId = null;
		confirming = false;
		// replace + reset:false: shareable URL, no history spam, focus and scroll stay put
		goto(`/fremgang?op=${next}`, { replace: true, reset: false });
	}

	function select(cell: ProgressCell) {
		selectedId = selectedId === cell.id ? null : cell.id;
	}

	function reset() {
		if (!profile) return;
		resetOperation(app.storage, profile.id, op);
		version++;
		selectedId = null;
		confirming = false;
	}

	const selected = 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50';
</script>

<svelte:head>
	<title>Fremgang · mattematte.no</title>
</svelte:head>

<BackButton url="/" />

<div class="max-h-svh w-full max-w-sm overflow-y-auto pt-12 pb-3 roomy:py-0">
	<h1 class="text-center text-2xl font-extrabold">Fremgang</h1>

	<div class="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Velg tabell">
		{#each OPERATIONS as candidate (candidate)}
			{const active = $derived(candidate === op)}
			<button
				type="button"
				class="btn btn-white py-2 text-sm {active ? selected : ''}"
				aria-pressed={active}
				onclick={() => setOp(candidate)}
			>
				{TAB_NAMES[candidate]}
			</button>
		{/each}
	</div>

	{#if profile && opState && counts}
		<p
			class="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs font-semibold text-slate-500"
			translate="no"
		>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true"
				></span>
				{counts.known} kan
			</span>
			<span aria-hidden="true">·</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true"></span>
				{counts.learning + counts.introducing} øver på
			</span>
			<span aria-hidden="true">·</span>
			<span class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-full bg-slate-200" aria-hidden="true"></span>
				{counts.new} ikke begynt
			</span>
		</p>

		<div class="mt-3">
			<ProgressGrid {grid} {op} selected={selectedId} onselect={select} />
		</div>

		<section class="card mt-3 p-4" aria-live="polite">
			{#if selectedCell}
				<FactDetail cell={selectedCell} {op} />
			{:else}
				<p class="text-center text-sm font-semibold text-slate-500">
					Trykk på en rute for å se detaljer
				</p>
			{/if}
		</section>

		<section class="card mt-3 p-4">
			<h2 class="mb-2 text-sm font-bold text-slate-500">Nullstill</h2>
			{#if confirming}
				<p class="mb-3 text-sm font-semibold text-slate-600">
					Er du sikker? Alt for {TAB_NAMES[op]} slettes for {profileLabel(profile)}.
				</p>
				<div class="grid grid-cols-2 gap-2">
					<button
						type="button"
						class="btn border-rose-600 bg-rose-500 py-2 text-white hover:bg-rose-400"
						onclick={reset}
					>
						Ja, nullstill
					</button>
					<button type="button" class="btn btn-white py-2" onclick={() => (confirming = false)}>
						Avbryt
					</button>
				</div>
			{:else}
				<button
					type="button"
					class="btn w-full border-rose-200 bg-white py-2 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
					onclick={() => (confirming = true)}
				>
					Nullstill {TAB_NAMES[op]}
				</button>
			{/if}
		</section>
	{/if}
</div>
