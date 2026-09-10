<script lang="ts">
	import AnswerButton from '#lib/components/AnswerButton.svelte';

	let {
		alternatives,
		answer,
		resetKey,
		highlight = false,
		disabled = false,
		onselect
	}: {
		alternatives: number[];
		answer: number;
		/** changes whenever the buttons should pop in afresh */
		resetKey: string;
		/** ring the correct button (error modelling) */
		highlight?: boolean;
		disabled?: boolean;
		onselect: (value: number) => void;
	} = $props();
</script>

<div class="flex justify-center gap-4 text-center text-xl" translate="no" inert={disabled}>
	{#each alternatives as alternative, index (index)}
		<AnswerButton
			{alternative}
			task={resetKey}
			isCorrect={alternative === answer}
			highlight={highlight && alternative === answer}
			onselect={() => onselect(alternative)}
		/>
	{/each}
</div>
