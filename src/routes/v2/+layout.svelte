<script lang="ts">
	import type { Snippet } from 'svelte';

	import { page } from '$app/state';

	import { app } from '#lib/v2/app.svelte.ts';

	let { children }: { children: Snippet } = $props();

	// ssr = false for /v2, so this runs in the browser before the first paint
	app.init();

	const onProfilePage = $derived(page.url.pathname === '/v2/profil');
	const inSession = $derived(page.url.pathname.endsWith('/okt'));
</script>

<div
	class="v2-shell relative flex h-svh w-full flex-col items-center justify-center overflow-hidden px-4"
>
	<div class="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
		<span
			class="absolute top-[12%] left-[8%] rotate-[-12deg] text-6xl font-extrabold text-amber-200/60"
			>×</span
		>
		<span
			class="absolute top-[20%] right-[10%] rotate-[10deg] text-5xl font-extrabold text-sky-200/70"
			>÷</span
		>
		<span
			class="absolute bottom-[18%] left-[12%] rotate-[8deg] text-5xl font-extrabold text-emerald-200/60"
			>=</span
		>
		<span
			class="absolute right-[8%] bottom-[10%] rotate-[-8deg] text-6xl font-extrabold text-rose-200/50"
			>?</span
		>
	</div>

	{#if app.profile && !inSession && !onProfilePage}
		<!-- An unnamed profile (the default on a fresh device) is the one gentle nudge to name it -->
		<nav aria-label="Spiller">
			<a
				class="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 z-20 inline-flex items-center gap-1.5 rounded-full border-2 border-slate-200 bg-white/80 px-3 py-1.5 text-sm font-semibold text-slate-500 shadow-xs backdrop-blur-sm transition-colors hover:border-slate-300 hover:text-slate-700"
				href="/v2/profil"
				aria-label={app.profile.name
					? `Bytt spiller (nå: ${app.profile.name})`
					: 'Gi spilleren et navn, eller bytt spiller'}
			>
				<span aria-hidden="true">{app.profile.emoji}</span>
				<span class="max-w-28 truncate">{app.profile.name || 'Gi navn'}</span>
			</a>
		</nav>
	{/if}

	<main class="relative z-[1] flex w-full flex-col items-center">
		{#if app.initialized}
			{@render children()}
		{/if}
	</main>
</div>

<style>
	/* White on emerald-500 is 2.5:1. The shared .btn-primary is v1's, so v2 darkens it
	   here (emerald-600 / -700: 3.77:1, enough for the large bold text every v2 primary
	   button has). */
	:global(.v2-shell .btn-primary:not(:disabled)) {
		background-color: #059669;
		border-color: #047857;
	}
	:global(.v2-shell .btn-primary:not(:disabled):hover) {
		background-color: #047857;
	}
	/* Tailwind 4's preflight gives <button> cursor: default. In v2 everything clickable
	   (buttons, links, role=button/radio such as the emoji picker) shows the hand, except
	   disabled controls and anything in an inert subtree (the answer buttons during the
	   feedback toast), which keep the default arrow. */
	:global(
		.v2-shell
			:is(button, a[href], [role='button'], [role='radio']):not(:disabled, [inert], [inert] *)
	) {
		cursor: pointer;
	}
</style>
