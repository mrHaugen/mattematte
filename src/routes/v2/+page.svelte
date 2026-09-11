<script lang="ts">
	const operations = [
		{
			name: 'Gange',
			sub: undefined,
			link: 'multiplication',
			symbol: '×',
			badge: 'bg-amber-100 text-amber-600',
			hover: 'hover:border-amber-300 hover:bg-amber-50'
		},
		{
			name: 'Dele',
			sub: undefined,
			link: 'division',
			symbol: '÷',
			badge: 'bg-sky-100 text-sky-600',
			hover: 'hover:border-sky-300 hover:bg-sky-50'
		},
		{
			name: 'Den store gangetabellen',
			sub: 'Gange med 11 til 19',
			link: 'big-multiplication',
			symbol: '×',
			badge: 'bg-violet-100 text-violet-600',
			hover: 'hover:border-violet-300 hover:bg-violet-50'
		}
	];
</script>

<svelte:head>
	<title>mattematte.no</title>
</svelte:head>

<div class="flex w-full max-w-sm flex-col text-center">
	<div class="mb-8" translate="no">
		<div class="text-4xl font-extrabold tracking-tight">
			matte<span class="text-emerald-500">matte</span><span class="text-slate-500">.no</span>
			<span
				class="ml-1 inline-block -translate-y-4 rounded-full bg-emerald-100 px-2 py-0.5 align-middle text-xs font-bold text-emerald-700"
				>v2</span
			>
		</div>
		<div class="mt-1 text-sm font-semibold text-slate-500">Bli knallgod i gangetabellen!</div>
	</div>

	<h1 class="mb-4 text-lg font-bold text-slate-600">Hva vil du øve på?</h1>

	<div class="flex flex-col space-y-3">
		{#each operations as operation (operation.link)}
			<a
				class="btn btn-white {operation.hover} group gap-4 p-4 text-left"
				translate="no"
				href="/v2/{operation.link}"
			>
				<span
					class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-3xl font-extrabold {operation.badge}"
					aria-hidden="true">{operation.symbol}</span
				>
				<span class="flex-1">
					<span class="block text-lg font-bold">{operation.name}</span>
					{#if operation.sub}
						<span class="block text-xs font-semibold text-slate-600">{operation.sub}</span>
					{/if}
				</span>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="20"
					height="20"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="text-slate-300 transition-transform group-hover:translate-x-1"
					aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg
				>
			</a>
		{/each}
	</div>

	<div class="mt-6 flex justify-center gap-3 text-sm font-semibold">
		<a
			class="rounded-full border-2 border-sky-200 bg-sky-50 px-4 py-1.5 text-sky-700 hover:border-sky-300"
			href="/v2/fremgang">📈 Fremgang</a
		>
		<a
			class="rounded-full border-2 border-slate-200 bg-white px-4 py-1.5 text-slate-600 hover:border-slate-300"
			href="/v2/innstillinger">⚙️ Innstillinger</a
		>
	</div>
</div>

<div class="fixed bottom-0 flex flex-col gap-1 py-5 text-center text-sm text-slate-500">
	<span>Alt lagres bare på denne enheten</span>
	<a
		class="font-semibold underline decoration-slate-300 underline-offset-4 hover:text-slate-600"
		href="/om">Om mattematte</a
	>
</div>
