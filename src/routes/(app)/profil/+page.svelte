<script lang="ts">
	import { goto } from '$app/navigation';

	import BackButton from '#lib/components/BackButton.svelte';
	import { app } from '#lib/app.svelte.ts';
	import ProfilePicker from '#lib/components/ProfilePicker.svelte';
</script>

<svelte:head>
	<title>Spiller · mattematte.no</title>
</svelte:head>

<BackButton url="/" />

<ProfilePicker
	profiles={app.profiles.profiles}
	activeId={app.profiles.activeId}
	onselect={(id) => {
		app.selectProfile(id);
		goto('/');
	}}
	onname={(name, emoji) => {
		app.nameProfile(name, emoji);
		goto('/');
	}}
	oncreate={(name, emoji) => {
		app.addProfile(name, emoji);
		goto('/');
	}}
	ondelete={(id) => app.removeProfile(id)}
/>
