<script lang="ts">
	import type { Principal } from '@icp-sdk/core/principal';
	import type { Snippet } from 'svelte';
	import CheckIcon from '$lib/components/icons/CheckIcon.svelte';
	import { i18n } from '$lib/stores/i18n.store';
	import { createCopyFeedback, type CopyOutcome } from '$lib/utils/clipboard.utils';
	import { shortPrincipal } from '$lib/utils/format.utils';

	interface Props {
		principal: Principal | string;
		ariaLabel?: string;
		class?: string;
		trailing?: Snippet;
	}

	let { principal, ariaLabel, class: extraClass = '', trailing }: Props = $props();

	let text = $derived(typeof principal === 'string' ? principal : principal.toText());
	let short = $derived(shortPrincipal(text));

	let outcome: CopyOutcome | undefined = $state(undefined);
	const feedback = createCopyFeedback((value) => (outcome = value));

	$effect(() => feedback.destroy);
</script>

<!-- The label states share one grid cell, so the button keeps the width of
     the widest one and never shifts its row. -->
<button
	type="button"
	onclick={() => feedback.copy(text)}
	disabled={text.length === 0}
	aria-label={ariaLabel ?? $i18n.core.text.copy_principal_value_aria.replace('{principal}', short)}
	class="inline-flex items-center disabled:opacity-60 {extraClass}"
>
	<span class="grid items-center justify-items-center">
		<span
			class="col-start-1 row-start-1 underline underline-offset-2 transition-opacity duration-200 ease-out"
			class:opacity-0={outcome !== undefined}
			aria-hidden="true"
		>
			{short}
		</span>
		<span
			class="col-start-1 row-start-1 inline-flex items-center gap-[6px] transition-opacity duration-200 ease-out"
			class:opacity-0={outcome !== 'copied'}
			aria-hidden="true"
		>
			<span class="inline-flex h-[14px] w-[14px] items-center">
				<CheckIcon />
			</span>
			{$i18n.core.text.copied}
		</span>
		<span
			class="col-start-1 row-start-1 transition-opacity duration-200 ease-out"
			class:opacity-0={outcome !== 'failed'}
			aria-hidden="true"
		>
			{$i18n.core.text.copy_failed}
		</span>
	</span>
	{@render trailing?.()}
</button>
<span class="sr-only" role="status" aria-live="polite">
	{#if outcome === 'copied'}
		{$i18n.core.text.copied}
	{:else if outcome === 'failed'}
		{$i18n.core.text.copy_failed}
	{/if}
</span>
