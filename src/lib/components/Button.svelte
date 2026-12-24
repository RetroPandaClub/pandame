<script lang="ts">
	import type { Snippet } from 'svelte';

	type Variant = 'primary' | 'secondary' | 'ghost';

	// `sm` in a dialog or a chat reply, `md` everywhere else.
	type Size = 'sm' | 'md';

	interface Props {
		children: Snippet;
		onclick?: () => void | Promise<void>;
		disabled?: boolean;
		loading?: boolean;
		variant?: Variant;
		size?: Size;
		fullWidth?: boolean;
		type?: 'button' | 'submit' | 'reset';
		ariaLabel?: string;
	}

	let {
		children,
		onclick,
		disabled = false,
		loading = false,
		variant = 'primary',
		size = 'md',
		fullWidth = false,
		type = 'button',
		ariaLabel
	}: Props = $props();

	const VARIANT: Record<Variant, string> = {
		primary:
			'bg-primary-stroke text-default-inverse hover:bg-primary-stroke/90 active:bg-primary-stroke/80',
		secondary:
			'bg-transparent border-[1.5px] border-primary-stroke text-primary-stroke hover:bg-primary-stroke/10 active:bg-primary-stroke/20',
		ghost:
			'bg-transparent text-primary-stroke hover:bg-primary-stroke/10 active:bg-primary-stroke/20'
	};

	const SIZE: Record<Size, string> = {
		sm: 'h-9 px-[18px] text-[12px] rounded-button',
		md: 'h-[40px] px-[20px] text-[12px] rounded-button'
	};

	let isDisabled = $derived(disabled || loading);
</script>

<button
	{type}
	{onclick}
	disabled={isDisabled}
	aria-label={ariaLabel}
	aria-busy={loading || undefined}
	class="press-spring inline-flex items-center justify-center gap-2 font-sans font-semibold {VARIANT[
		variant
	]} {SIZE[size]} {fullWidth ? 'w-full' : ''} {isDisabled ? 'cursor-not-allowed opacity-40' : ''}"
>
	{#if loading}
		<span
			class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
			aria-hidden="true"
		></span>
	{/if}

	{@render children()}
</button>
