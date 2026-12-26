<script lang="ts">
	import type { Snippet } from 'svelte';

	import { page } from '$app/state';

	import { app } from '#lib/app.svelte.ts';

	let { children }: { children: Snippet } = $props();

	// ssr = false for this group, so this runs in the browser before the first paint
	app.init();

	const onProfilePage = $derived(page.url.pathname === '/profil');
	const inSession = $derived(page.url.pathname.endsWith('/okt'));
</script>

<div class="relative flex h-svh w-full flex-col items-center justify-center overflow-hidden px-4">
	<div class="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
		<span
			class="absolute top-[12%] left-[8%] rotate-[-12deg] text-6xl font-extrabold text-amber-200/60"
		>
			×
		</span>
		<span
			class="absolute top-[20%] right-[10%] rotate-[10deg] text-5xl font-extrabold text-sky-200/70"
		>
			÷
		</span>
		<span
			class="absolute bottom-[18%] left-[12%] rotate-[8deg] text-5xl font-extrabold text-emerald-200/60"
		>
			=
		</span>
		<span
			class="absolute right-[8%] bottom-[10%] rotate-[-8deg] text-6xl font-extrabold text-rose-200/50"
		>
			?
		</span>
	</div>

	{#if app.profile && !inSession && !onProfilePage}
		<!-- An unnamed profile (the default on a fresh device) is the one gentle nudge to name it -->
		<nav aria-label="Spiller">
			<a
				class="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 z-20 inline-flex items-center gap-1.5 rounded-full border-2 border-slate-200 bg-white/80 px-3 py-1.5 text-sm font-semibold text-slate-500 shadow-xs backdrop-blur-sm transition-colors hover:border-slate-300 hover:text-slate-700"
				href="/profil"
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
