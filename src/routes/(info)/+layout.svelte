<script>
	let { children } = $props();
</script>

<svelte:head>
	<title>mattematte.no</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center px-4 py-20">
	<div class="card w-full max-w-prose p-6 sm:p-10">
		{@render children()}
	</div>
</div>
