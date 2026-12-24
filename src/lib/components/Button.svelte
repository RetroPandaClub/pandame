<script lang="ts">
	import type { Snippet } from 'svelte';

	type Variant = 'primary' | 'secondary' | 'ghost';

	// `xs` inline CTA · `sm` chat-reply pill · `md` canonical CTA · `lg` hero CTA.
	type Size = 'xs' | 'sm' | 'md' | 'lg';

	interface Props {
		children: Snippet;
		/** Where it leads: renders a link, which has no disabled or loading state. */
		href?: string;
		onclick?: () => void | Promise<void>;
		disabled?: boolean;
		loading?: boolean;
		variant?: Variant;
		size?: Size;
		fullWidth?: boolean;
		type?: 'button' | 'submit' | 'reset';
		ariaLabel?: string;
		leading?: Snippet;
		trailing?: Snippet;
	}

	let {
		children,
		href,
		onclick,
		disabled = false,
		loading = false,
		variant = 'primary',
		size = 'md',
		fullWidth = false,
		type = 'button',
		ariaLabel,
		leading,
		trailing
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
		xs: 'h-[31px] px-[14px] text-[11.4px] rounded-[9px]',
		sm: 'h-9 px-[18px] text-[12px] rounded-button',
		md: 'h-[40px] px-[20px] text-[12px] rounded-button',
		lg: 'h-[54px] px-[28px] text-body1 rounded-button'
	};

	let isDisabled = $derived(disabled || loading);
	let classes = $derived(
		`press-spring inline-flex items-center justify-center gap-2 font-sans font-semibold ${VARIANT[variant]} ${SIZE[size]} ${fullWidth ? 'w-full' : ''} ${isDisabled ? 'cursor-not-allowed opacity-40' : ''}`
	);
</script>

{#snippet content()}
	{#if loading}
		<span
			class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
			aria-hidden="true"
		></span>
	{:else if leading}
		{@render leading()}
	{/if}

	{@render children()}

	{#if trailing && !loading}
		{@render trailing()}
	{/if}
{/snippet}

{#if href !== undefined}
	<a {href} aria-label={ariaLabel} class={classes}>
		{@render content()}
	</a>
{:else}
	<button
		{type}
		{onclick}
		disabled={isDisabled}
		aria-label={ariaLabel}
		aria-busy={loading || undefined}
		class={classes}
	>
		{@render content()}
	</button>
{/if}
