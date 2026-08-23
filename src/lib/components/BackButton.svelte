<script lang="ts">
	import BackLink from '#lib/components/BackLink.svelte';

	let { url } = $props();
</script>

<!-- Small screens: pinned to the top-left corner of the viewport.
	 Roomy screens: in flow, above and to the left of the page heading.
	 The challenge screen positions its own BackLink alongside the countdown. -->
<div
	class="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] left-3 z-20 roomy:static roomy:mb-6 roomy:w-full roomy:max-w-sm"
	aria-hidden="true"
>
	<BackLink {url} />
</div>
