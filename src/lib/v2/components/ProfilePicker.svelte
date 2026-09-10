<script lang="ts">
	import { PROFILE_EMOJIS, type Profile } from '#lib/v2/profiles.ts';

	let {
		profiles,
		activeId,
		onselect,
		oncreate,
		ondelete
	}: {
		profiles: Profile[];
		activeId: string | null;
		onselect: (id: string) => void;
		oncreate: (name: string, emoji: string) => void;
		ondelete: (id: string) => void;
	} = $props();

	let name = $state('');
	let emoji = $state<string>(PROFILE_EMOJIS[0]);
	let confirmingId = $state<string | null>(null);

	const canCreate = $derived(name.trim().length > 0);

	function create(event: SubmitEvent) {
		event.preventDefault();
		if (!canCreate) return;
		oncreate(name.trim(), emoji);
		name = '';
	}
</script>

<div class="flex w-full max-w-sm flex-col gap-6">
	<h1 class="text-center text-2xl font-extrabold">Hvem øver i dag?</h1>

	{#if profiles.length > 0}
		<ul class="flex flex-col gap-3">
			{#each profiles as profile (profile.id)}
				<li class="flex items-stretch gap-2">
					<button
						type="button"
						class="btn btn-white flex-1 justify-start gap-4 p-4 text-left {profile.id === activeId
							? 'border-emerald-300'
							: ''}"
						onclick={() => onselect(profile.id)}
					>
						<span class="text-3xl" aria-hidden="true">{profile.emoji}</span>
						<span class="truncate text-lg font-bold">{profile.name}</span>
					</button>
					{#if confirmingId === profile.id}
						<div class="flex flex-col justify-center gap-1 text-xs font-semibold">
							<span class="text-center text-slate-500">Sikker?</span>
							<button
								type="button"
								class="btn border-rose-300 bg-rose-50 px-2 py-1 text-rose-700 hover:bg-rose-100"
								onclick={() => {
									confirmingId = null;
									ondelete(profile.id);
								}}>Ja, slett</button
							>
							<button
								type="button"
								class="btn btn-white px-2 py-1"
								onclick={() => (confirmingId = null)}>Avbryt</button
							>
						</div>
					{:else}
						<button
							type="button"
							class="self-center rounded-full px-2 py-1 text-xs font-semibold text-slate-400 hover:text-rose-600"
							aria-label="Slett {profile.name}"
							onclick={() => (confirmingId = profile.id)}>Slett</button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	<form class="card flex flex-col gap-4 px-5 py-5" onsubmit={create}>
		<h2 class="text-lg font-bold text-slate-600">Ny spiller</h2>
		<label class="flex flex-col gap-1 text-sm font-semibold text-slate-500">
			Navn
			<input
				class="rounded-2xl border-2 border-slate-200 px-4 py-3 text-base font-bold text-slate-800 outline-none focus:border-emerald-400"
				type="text"
				name="name"
				maxlength="20"
				required
				autocomplete="off"
				bind:value={name}
			/>
		</label>
		<fieldset class="flex flex-col gap-1">
			<legend class="mb-1 text-sm font-semibold text-slate-500">Velg figur</legend>
			<div class="grid grid-cols-6 gap-2">
				{#each PROFILE_EMOJIS as candidate (candidate)}
					<button
						type="button"
						class="btn btn-white aspect-square p-0 text-2xl {candidate === emoji
							? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-50'
							: ''}"
						role="radio"
						aria-checked={candidate === emoji}
						aria-label={candidate}
						onclick={() => (emoji = candidate)}>{candidate}</button
					>
				{/each}
			</div>
		</fieldset>
		<button type="submit" class="btn btn-primary w-full py-3 text-xl" disabled={!canCreate}
			>Lag spiller</button
		>
	</form>
</div>
