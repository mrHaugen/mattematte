<script lang="ts">
	import AnswerButton from '#lib/components/AnswerButton.svelte';

	let {
		alternatives,
		answer,
		resetKey,
		disabled = false,
		onselect
	}: {
		alternatives: number[];
		answer: number;
		/** changes whenever the buttons should pop in afresh */
		resetKey: string;
		disabled?: boolean;
		onselect: (value: number) => void;
	} = $props();
</script>

<!-- data-answers: the session moves focus to the first answer when a phase change lost it -->
<div
	class="flex justify-center gap-4 text-center text-xl"
	translate="no"
	inert={disabled}
	data-answers
>
	{#each alternatives as alternative, index (index)}
		<AnswerButton
			{alternative}
			task={resetKey}
			isCorrect={alternative === answer}
			onselect={() => onselect(alternative)}
		/>
	{/each}
</div>
