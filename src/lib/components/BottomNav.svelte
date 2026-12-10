<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		left?: Snippet;
		right?: Snippet;
		/**
		 * The raised centre button. Rendered inside a circular white
		 * floating frame that breaks out the top of the nav.
		 */
		center?: Snippet;
		ariaLabel?: string;
	}

	let { left, right, center, ariaLabel = 'Primary navigation' }: Props = $props();
</script>

<nav
	class="bg-bg-elevated rounded-t-bottom-nav shadow-bottom-nav vt-bottom-nav sticky bottom-0 z-30 mt-auto pb-[env(safe-area-inset-bottom)]"
	aria-label={ariaLabel}
>
	<div class="relative flex h-[75px] items-center justify-center">
		<div class="flex w-[244px] items-center justify-between">
			<div class="flex items-center">
				{#if left}{@render left()}{/if}
			</div>

			<div class="flex items-center">
				{#if right}{@render right()}{/if}
			</div>
		</div>

		{#if center}
			<div
				class="bg-bg-elevated shadow-raised-button absolute -top-[38px] left-1/2 flex h-[75px] w-[75px] -translate-x-1/2 items-center justify-center rounded-full"
			>
				{@render center()}
			</div>
		{/if}
	</div>
</nav>
