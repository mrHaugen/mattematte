<script>
	import '../app.css';
	import { page } from '$app/state';
	let { children } = $props();

	// v2 pages set their own <title>; the browser only uses the first one in <head>
	const isV2 = $derived(page.url.pathname.startsWith('/v2'));
</script>

<svelte:head>
	<script defer data-domain="mattematte.no" src="https://plausible.io/js/script.js"></script>
	{#if !isV2}
		<title>mattematte.no</title>
	{/if}
</svelte:head>

{@render children()}
