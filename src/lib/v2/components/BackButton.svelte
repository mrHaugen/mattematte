<script lang="ts">
	import BackLink from '#lib/components/BackLink.svelte';

	let { url } = $props();
</script>

<!-- A copy of v1's BackButton without aria-hidden: a hidden container must not hold a
	 focusable link (axe: aria-hidden-focus).
	 Small screens: pinned to the top-left corner of the viewport.
	 Roomy screens: in flow, above and to the left of the page heading. -->
<div
	class="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] left-3 z-20 roomy:static roomy:mb-6 roomy:w-full roomy:max-w-sm"
>
	<BackLink {url} />
</div>
