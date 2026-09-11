<script lang="ts">
	import BackButton from '#lib/v2/components/BackButton.svelte';
	import { app } from '#lib/v2/app.svelte.ts';
	import { profileLabel } from '#lib/v2/profiles.ts';
	import type { AnswerMode } from '#lib/v2/settings.ts';

	const MODES: { value: AnswerMode; label: string; sub: string }[] = [
		{
			value: 'auto',
			label: 'Automatisk',
			sub: 'Svaralternativer på nye regnestykker, tastatur når du kan dem'
		},
		{ value: 'buttons', label: 'Alltid flervalg', sub: 'Velg blant tre svaralternativer' },
		{ value: 'numpad', label: 'Alltid tastatur', sub: 'Skriv svaret selv. Best for å huske' }
	];

	const selected = 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50';
</script>

<svelte:head>
	<title>Innstillinger · mattematte.no</title>
</svelte:head>

<BackButton url="/v2" />

<div class="flex w-full max-w-sm flex-col gap-4">
	<h1 class="text-center text-2xl font-extrabold">Innstillinger</h1>

	<section class="card p-4">
		<h2 class="mb-2 text-sm font-bold text-slate-500">Svarmåte</h2>
		<div class="flex flex-col gap-2" role="group" aria-label="Svarmåte">
			{#each MODES as mode (mode.value)}
				{@const active = app.settings.answerMode === mode.value}
				<button
					type="button"
					class="btn btn-white flex-col items-start px-4 py-3 text-left {active ? selected : ''}"
					aria-pressed={active}
					onclick={() => app.updateSettings({ answerMode: mode.value })}
				>
					<span class="text-base font-bold">{mode.label}</span>
					<span class="text-xs font-semibold {active ? 'text-emerald-700' : 'text-slate-500'}"
						>{mode.sub}</span
					>
				</button>
			{/each}
		</div>
		{#if app.profile}
			<p class="mt-3 text-xs font-semibold text-slate-500">
				Innstillingene gjelder for {profileLabel(app.profile)}
			</p>
		{/if}
	</section>

	<section class="card p-4">
		<h2 class="mb-2 text-sm font-bold text-slate-500">Spiller</h2>
		<a class="btn btn-white w-full py-3" href="/v2/profil">Bytt spiller</a>
	</section>
</div>
