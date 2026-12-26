<script lang="ts">
	import { PROFILE_EMOJIS } from '#lib/profiles.ts';

	let {
		heading,
		submitLabel,
		initialName = '',
		initialEmoji = PROFILE_EMOJIS[0],
		allowEmptyName = false,
		onsubmit,
		oncancel
	}: {
		heading: string;
		submitLabel: string;
		initialName?: string;
		initialEmoji?: string;
		/** naming the active profile may be skipped; a new sibling profile needs a name */
		allowEmptyName?: boolean;
		onsubmit: (name: string, emoji: string) => void;
		oncancel?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let name = $state(initialName);
	// svelte-ignore state_referenced_locally
	let emoji = $state(initialEmoji);

	const canSubmit = $derived(allowEmptyName || name.trim().length > 0);

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) return;
		onsubmit(name.trim(), emoji);
	}
</script>

<form class="card flex flex-col gap-4 px-5 py-5" onsubmit={submit}>
	<h2 class="text-lg font-bold text-slate-600">{heading}</h2>
	<label class="flex flex-col gap-1 text-sm font-semibold text-slate-500">
		Navn
		<input
			class="rounded-2xl border-2 border-slate-200 px-4 py-3 text-base font-bold text-slate-800 outline-none focus:border-emerald-400"
			type="text"
			name="name"
			maxlength="20"
			required={!allowEmptyName}
			autocomplete="off"
			bind:value={name}
		/>
	</label>
	<fieldset class="flex flex-col gap-1">
		<legend class="mb-1 text-sm font-semibold text-slate-500">Velg figur</legend>
		<div class="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Figur">
			{#each PROFILE_EMOJIS as candidate (candidate)}
				<button
					type="button"
					class="btn btn-white aspect-square p-0 text-2xl {candidate === emoji
						? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-50'
						: ''}"
					role="radio"
					aria-checked={candidate === emoji}
					aria-label={candidate}
					onclick={() => (emoji = candidate)}
				>
					{candidate}
				</button>
			{/each}
		</div>
	</fieldset>
	<button type="submit" class="btn btn-primary w-full py-3 text-xl" disabled={!canSubmit}>
		{submitLabel}
	</button>
	{#if oncancel}
		<button type="button" class="btn btn-white w-full py-2 text-base" onclick={oncancel}>
			Avbryt
		</button>
	{/if}
</form>
