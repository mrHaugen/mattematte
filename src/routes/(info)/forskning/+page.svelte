<script lang="ts">
	import BackButton from '#lib/components/BackButton.svelte';

	let { data }: { data: { html: string } } = $props();
</script>

<svelte:head>
	<title>Forskningen bak · mattematte.no</title>
</svelte:head>

<BackButton url="/om" />

<div class="flex flex-col space-y-6">
	<div class="space-y-3 leading-relaxed text-slate-600">
		<h1 class="text-2xl font-extrabold text-slate-800">Forskningen bak mattematte.no</h1>
		<p>
			Dette er rapporten appen bygger på: en gjennomgang av hva forskningen sier om hvordan barn
			lærer gangetabellen, med vekt på barn som strever. Den er skrevet på engelsk. En kort
			oppsummering på norsk, og hva vi gjorde med den, står på
			<a
				class="font-semibold underline decoration-slate-300 underline-offset-4 hover:text-slate-800"
				href="/om"
			>
				Om mattematte.no
			</a>.
		</p>
	</div>

	<!-- The report is our own markdown, rendered at build time -->
	<div class="report leading-relaxed text-slate-600" lang="en">
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html data.html}
	</div>
</div>

<style>
	/* A small typographic scale for the rendered markdown; the app has no prose plugin */
	.report :global(h1) {
		display: none; /* the page has its own heading */
	}
	.report :global(h2) {
		margin-top: 2rem;
		margin-bottom: 0.75rem;
		font-size: 1.25rem;
		font-weight: 800;
		color: var(--color-slate-800);
	}
	.report :global(h3) {
		margin-top: 1.5rem;
		margin-bottom: 0.5rem;
		font-size: 1.05rem;
		font-weight: 700;
		color: var(--color-slate-800);
	}
	.report :global(p) {
		margin-bottom: 0.875rem;
	}
	.report :global(ul),
	.report :global(ol) {
		margin-bottom: 0.875rem;
		padding-left: 1.25rem;
	}
	.report :global(ul) {
		list-style: disc;
	}
	.report :global(ol) {
		list-style: decimal;
	}
	.report :global(li) {
		margin-bottom: 0.5rem;
	}
	.report :global(strong) {
		font-weight: 700;
		color: var(--color-slate-800);
	}
	.report :global(a) {
		font-weight: 600;
		text-decoration: underline;
		text-decoration-color: var(--color-slate-300);
		text-underline-offset: 4px;
		overflow-wrap: anywhere;
	}
	.report :global(a:hover) {
		color: var(--color-slate-800);
	}
	.report :global(code) {
		font-size: 0.9em;
	}
</style>
