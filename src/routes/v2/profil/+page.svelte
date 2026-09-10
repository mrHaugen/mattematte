<script lang="ts">
	import { goto } from '$app/navigation';

	import BackButton from '#lib/components/BackButton.svelte';
	import { app } from '#lib/v2/app.svelte.ts';
	import ProfilePicker from '#lib/v2/components/ProfilePicker.svelte';
</script>

{#if app.profile}
	<BackButton url="/v2" />
{/if}

<ProfilePicker
	profiles={app.profiles.profiles}
	activeId={app.profiles.activeId}
	onselect={(id) => {
		app.selectProfile(id);
		goto('/v2');
	}}
	oncreate={(name, emoji) => {
		app.addProfile(name, emoji);
		goto('/v2');
	}}
	ondelete={(id) => app.removeProfile(id)}
/>
