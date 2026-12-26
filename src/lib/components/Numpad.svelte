<script lang="ts">
	let {
		value = $bindable(''),
		maxDigits = 3,
		disabled = false,
		onsubmit,
		onfirstkey
	}: {
		value?: string;
		maxDigits?: number;
		disabled?: boolean;
		onsubmit: (value: number) => void;
		/** fired when a digit lands in an empty field; the parent measures retrieval latency from it */
		onfirstkey?: () => void;
	} = $props();

	const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

	function digit(d: string) {
		if (disabled) return;
		// no leading zeros
		if (value === '' && d === '0') return;
		if (value.length >= maxDigits) return;
		if (value === '') onfirstkey?.();
		value += d;
	}

	function backspace() {
		if (disabled) return;
		value = value.slice(0, -1);
	}

	function clear() {
		if (disabled) return;
		value = '';
	}

	function submit() {
		if (disabled || value === '') return;
		onsubmit(Number(value));
	}

	function onkeydown(event: KeyboardEvent) {
		if (disabled || event.metaKey || event.ctrlKey || event.altKey) return;
		const key = event.key;
		if (key.length === 1 && key >= '0' && key <= '9') {
			digit(key);
		} else if (key === 'Backspace') {
			backspace();
		} else if (key === 'Enter') {
			submit();
		} else if (key === 'Escape') {
			clear();
		} else {
			return;
		}
		event.preventDefault();
	}
</script>

<svelte:window {onkeydown} />

<div class="sr-only" aria-live="polite">{value === '' ? '' : `Du har skrevet ${value}`}</div>

<div
	class="grid w-full max-w-xs grid-cols-3 gap-2"
	role="group"
	aria-label="Tastatur"
	translate="no"
>
	{#each DIGITS as d (d)}
		<button
			type="button"
			class="btn btn-white h-16 text-2xl font-extrabold"
			{disabled}
			onclick={() => digit(d)}
		>
			{d}
		</button>
	{/each}
	<button
		type="button"
		class="btn btn-white h-16 text-2xl font-extrabold"
		aria-label="Slett"
		{disabled}
		onclick={backspace}
	>
		⌫
	</button>
	<button
		type="button"
		class="btn btn-white h-16 text-2xl font-extrabold"
		{disabled}
		onclick={() => digit('0')}
	>
		0
	</button>
	<button
		type="button"
		class="btn btn-primary h-16 text-2xl font-extrabold"
		disabled={disabled || value === ''}
		onclick={submit}
	>
		Svar
	</button>
</div>
