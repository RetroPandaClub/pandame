<script lang="ts">
	type Variant = 'default' | 'active';

	interface Props {
		id: string;
		value: string;
		placeholder?: string;
		type?: 'text' | 'email' | 'url' | 'number' | 'datetime-local';
		inputmode?: 'text' | 'numeric' | 'decimal' | 'email' | 'url';
		ariaDescribedby?: string;
		/**
		 * `default`: 1.5 px solid light-purple border, the resting
		 * state for every form input.
		 * `active`: 1 px solid primary-stroke border, the highlighted
		 * variant used by the Amount/Currency input on the
		 * Create-Deal screen.
		 */
		variant?: Variant;
	}

	let {
		id,
		value = $bindable(''),
		placeholder,
		type = 'text',
		inputmode,
		ariaDescribedby,
		variant = 'default'
	}: Props = $props();

	const VARIANT: Record<Variant, string> = {
		default: 'border-[1.5px] border-border focus:border-primary-stroke',
		active: 'border border-primary-stroke focus:border-primary'
	};

	const handleInput = (event: Event) => {
		const target = event.target as HTMLInputElement;
		value = target.value;
	};
</script>

<!--
  41 px tall, full-width, `rounded-input` (8 px), 10 px inset.
  Placeholder + value rendered in Poppins Regular 14 px Blu Night
  with the resting / active border defined by `VARIANT`.
-->
<input
	{id}
	{value}
	{placeholder}
	{type}
	{inputmode}
	oninput={handleInput}
	aria-describedby={ariaDescribedby}
	class="bg-bg-elevated text-default placeholder:text-subtle rounded-input focus:ring-primary/20 h-[41px] w-full px-[10px] font-sans text-[14px] leading-none focus:ring-2 focus:outline-none {VARIANT[
		variant
	]}"
/>
