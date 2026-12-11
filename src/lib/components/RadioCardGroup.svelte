<script lang="ts" generics="T extends string">
	interface Option {
		id: T;
		title: string;
		description: string;
	}

	interface Props {
		options: readonly Option[];
		value: T | undefined;
		ariaLabel: string;
		onchange?: (next: T) => void;
		disabled?: boolean;
	}

	let {
		options,
		value = $bindable(undefined),
		ariaLabel,
		onchange = () => {},
		disabled = false
	}: Props = $props();

	const select = (id: T) => () => {
		if (disabled) {
			return;
		}
		value = id;
		onchange(id);
	};
</script>

<div role="radiogroup" aria-label={ariaLabel} class="flex flex-col gap-2">
	{#each options as option (option.id)}
		{@const active = value === option.id}
		<button
			type="button"
			role="radio"
			aria-checked={active}
			{disabled}
			onclick={select(option.id)}
			class="flex flex-col items-start gap-1 rounded-md border-[1.5px] px-4 py-3 text-left transition-colors {active
				? 'border-primary-stroke bg-primary/10 text-default'
				: 'border-border-soft bg-bg-elevated text-default hover:border-primary-stroke/60'} {disabled
				? 'cursor-not-allowed opacity-60'
				: ''}"
		>
			<span class="text-body1 font-bold">{option.title}</span>
			<span class="text-body2 text-muted">{option.description}</span>
		</button>
	{/each}
</div>
