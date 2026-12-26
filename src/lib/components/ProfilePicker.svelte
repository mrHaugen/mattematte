<script lang="ts">
	import ProfileForm from '#lib/components/ProfileForm.svelte';
	import { profileLabel, type Profile } from '#lib/profiles.ts';

	let {
		profiles,
		activeId,
		onselect,
		onname,
		oncreate,
		ondelete
	}: {
		profiles: Profile[];
		activeId: string | null;
		onselect: (id: string) => void;
		/** names the active profile */
		onname: (name: string, emoji: string) => void;
		oncreate: (name: string, emoji: string) => void;
		ondelete: (id: string) => void;
	} = $props();

	const active = $derived(profiles.find((p) => p.id === activeId) ?? null);
	const others = $derived(profiles.filter((p) => p.id !== activeId));

	let adding = $state(false);
	let confirmingId = $state<string | null>(null);
</script>

{#snippet confirmDelete(id: string)}
	<button
		type="button"
		class="btn border-rose-300 bg-rose-50 px-2 py-1 text-rose-700 hover:bg-rose-100"
		onclick={() => {
			confirmingId = null;
			ondelete(id);
		}}
	>
		Ja, slett
	</button>
	<button type="button" class="btn btn-white px-2 py-1" onclick={() => (confirmingId = null)}>
		Avbryt
	</button>
{/snippet}

<!-- Nobody has to sign up: the device already has an active profile, so this page is where it
	 gets a name, and where siblings sharing a device add and switch between theirs. -->
<div class="flex w-full max-w-sm flex-col gap-6">
	<h1 class="text-center text-2xl font-extrabold">
		{active?.name ? 'Spiller' : 'Hva heter du?'}
	</h1>

	{#if active}
		{#key active.id}
			<ProfileForm
				heading={active.name ? 'Navn og figur' : 'Du kan øve uten navn'}
				submitLabel="Lagre"
				initialName={active.name}
				initialEmoji={active.emoji}
				allowEmptyName
				onsubmit={onname}
			/>
		{/key}
	{/if}

	{#if others.length > 0}
		<section class="flex flex-col gap-3">
			<h2 class="text-center text-lg font-bold text-slate-600">Bytt spiller</h2>
			<ul class="flex flex-col gap-3">
				{#each others as profile (profile.id)}
					<li class="flex items-stretch gap-2">
						<button
							type="button"
							class="btn btn-white flex-1 justify-start gap-4 p-4 text-left"
							onclick={() => onselect(profile.id)}
						>
							<span class="text-3xl" aria-hidden="true">{profile.emoji}</span>
							<span class={['truncate text-lg font-bold', { 'text-slate-500': !profile.name }]}>
								{profile.name || 'Uten navn'}
							</span>
						</button>
						{#if confirmingId === profile.id}
							<div class="flex flex-col justify-center gap-1 text-xs font-semibold">
								<span class="text-center text-slate-500">Sikker?</span>
								{@render confirmDelete(profile.id)}
							</div>
						{:else}
							<button
								type="button"
								class="self-center rounded-full px-2 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
								aria-label="Slett {profileLabel(profile)}"
								onclick={() => (confirmingId = profile.id)}
							>
								Slett
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if adding}
		<ProfileForm
			heading="Ny spiller"
			submitLabel="Lag spiller"
			onsubmit={(name, emoji) => {
				adding = false;
				oncreate(name, emoji);
			}}
			oncancel={() => (adding = false)}
		/>
	{:else}
		<button
			type="button"
			class="btn btn-white w-full py-3 text-base"
			onclick={() => (adding = true)}
		>
			Legg til en spiller til
		</button>
	{/if}

	{#if active}
		<div class="flex flex-col items-center gap-1 text-xs font-semibold text-slate-500">
			<span>Alt lagres bare på denne enheten.</span>
			{#if confirmingId === active.id}
				<div class="flex items-center gap-2">
					<span>Slette spilleren og all fremgang?</span>
					{@render confirmDelete(active.id)}
				</div>
			{:else}
				<button
					type="button"
					class="rounded-full px-2 py-1 hover:text-rose-600"
					onclick={() => (confirmingId = active.id)}
				>
					Slett denne spilleren
				</button>
			{/if}
		</div>
	{/if}
</div>
