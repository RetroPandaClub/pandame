<script lang="ts">
	import type { Snippet } from 'svelte';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import CloseIcon from '$lib/components/icons/CloseIcon.svelte';
	import { i18n } from '$lib/stores/i18n.store';

	interface Props {
		open: boolean;
		onclose?: () => void;
		title?: string;
		children: Snippet;
		footer?: Snippet;
	}

	let { open, onclose = () => {}, title, children, footer }: Props = $props();

	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') {
			onclose();
		}
	};
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
	<div
		class="animate-fade fixed inset-0 z-50 flex items-center justify-center p-4 md:p-16"
		role="dialog"
		aria-modal="true"
		aria-label={title}
	>
		<div
			class="bg-bg-elevated text-default border-border-soft shadow-primary/10 relative z-10 w-full max-w-xl rounded-xl border p-6 shadow-2xl"
		>
			{#if title !== undefined}
				<header class="mb-4 flex items-center justify-between">
					<h2 class="text-xl font-bold">{title}</h2>
					<button
						type="button"
						aria-label={$i18n.core.text.close}
						onclick={onclose}
						class="hover:text-primary active:text-primary/80"
					>
						<span class="flex h-[12px] w-[12px] items-center"><CloseIcon /></span>
					</button>
				</header>
			{/if}

			<div class="space-y-4">
				{@render children()}
			</div>

			{#if footer}
				<footer class="mt-6 flex items-center justify-end gap-2">
					{@render footer()}
				</footer>
			{/if}
		</div>
	</div>

	<Backdrop />
{/if}
