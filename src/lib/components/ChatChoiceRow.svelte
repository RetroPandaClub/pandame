<script lang="ts">
	import type { Snippet } from 'svelte';
	import { i18n } from '$lib/stores/i18n.store';

	type Variant = 'primary' | 'secondary';

	interface Choice {
		id: string;
		label: string;
		disabled?: boolean;
		onclick?: () => void | Promise<void>;
		/** Where it leads: renders a link. */
		href?: string;
		/** A choice that opens the next question, and whether it is the one taken. */
		pressed?: boolean;
	}

	interface Props {
		choices: readonly Choice[];
		ariaLabel?: string;
		/** Optional snippet for an extra free-form CTA after the choices. */
		extra?: Snippet;
		/**
		 * Wrap pills onto multiple rows instead of keeping them on a
		 * single line. Used when the row carries more than two choices
		 * (e.g. the See-Deal filter set in the home chatbot, which lays
		 * four pills out 2 × 2). Pills keep their natural width; they
		 * never truncate.
		 */
		wrap?: boolean;
	}

	let { choices, ariaLabel, extra, wrap = false }: Props = $props();

	// Reply pills pop in one after the other, like a bot finishing its sentence.
	const POP_STAGGER_MS = 60;

	const VARIANT: Record<Variant, string> = {
		primary: 'bg-primary-stroke text-default-inverse border-primary-stroke shadow-pill-primary',
		secondary: 'bg-transparent text-primary-stroke border-primary-stroke shadow-pill-stroke'
	};

	const pill = ({ pressed = false, disabled = false }: Choice): string =>
		[
			'press-spring motion-safe:animate-pop flex h-[38px] items-center justify-center rounded-tl-[50px] rounded-tr-[22px] rounded-br-[50px] rounded-bl-[22px] border px-[20px] font-sans text-[12px] font-medium',
			wrap ? 'shrink-0 whitespace-nowrap' : 'min-w-0 shrink truncate',
			VARIANT[pressed ? 'primary' : 'secondary'],
			disabled ? 'cursor-not-allowed opacity-40' : 'hover:opacity-90 active:opacity-80'
		].join(' ');
</script>

<!--
  `pl-[88px]` indents the row under the 70 px bot avatar + 18 px
  gap. In the default (single-line) layout, `flex-nowrap` + `min-w-0
  shrink` on each pill keeps the pair on one line even on a 375 px
  frame; labels truncate before they wrap to a second row. In the
  `wrap` layout pills keep their natural width and flow onto the
  next line when they don't fit; `gap-y-[12px]` keeps the rows
  from touching.
-->
<div
	class="flex items-center gap-x-[9px] pr-[12px] pl-[88px] {wrap
		? 'flex-wrap items-start gap-y-[12px]'
		: 'flex-nowrap'}"
	role="group"
	aria-label={ariaLabel ?? $i18n.home.reply_choices_aria}
>
	{#each choices as choice, i (choice.id)}
		{#if choice.href !== undefined}
			<a href={choice.href} style:animation-delay="{i * POP_STAGGER_MS}ms" class={pill(choice)}>
				{choice.label}
			</a>
		{:else}
			<button
				type="button"
				style:animation-delay="{i * POP_STAGGER_MS}ms"
				disabled={choice.disabled}
				aria-pressed={choice.pressed}
				onclick={choice.onclick}
				class={pill(choice)}
			>
				{choice.label}
			</button>
		{/if}
	{/each}

	{#if extra}
		{@render extra()}
	{/if}
</div>
