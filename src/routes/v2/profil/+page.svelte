<script lang="ts">
	import { goto } from '$app/navigation';

	import BackButton from '#lib/v2/components/BackButton.svelte';
	import { app } from '#lib/v2/app.svelte.ts';
	import ProfilePicker from '#lib/v2/components/ProfilePicker.svelte';
</script>

<svelte:head>
	<title>Spiller · mattematte.no</title>
</svelte:head>

<BackButton url="/v2" />

<ProfilePicker
	profiles={app.profiles.profiles}
	activeId={app.profiles.activeId}
	onselect={(id) => {
		app.selectProfile(id);
		goto('/v2');
	}}
	onname={(name, emoji) => {
		app.nameProfile(name, emoji);
		goto('/v2');
	}}
	oncreate={(name, emoji) => {
		app.addProfile(name, emoji);
		goto('/v2');
	}}
	ondelete={(id) => app.removeProfile(id)}
/>
