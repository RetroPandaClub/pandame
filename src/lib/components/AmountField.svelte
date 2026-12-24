<script lang="ts">
	import TextInput from '$lib/components/TextInput.svelte';
	import { i18n } from '$lib/stores/i18n.store';
	import { tokenFailedStore } from '$lib/stores/token-failed.store';
	import type { Token } from '$lib/types/token';

	interface Props {
		value: string;
		/** `undefined` until its ledger has described it. */
		token: Token | undefined;
	}

	let { value = $bindable(), token }: Props = $props();
</script>

<div class="flex flex-col gap-[8px]">
	<div class="flex items-center justify-between">
		<label for="amount" class="text-default text-label font-sans font-medium tracking-[-0.32px]">
			{$i18n.create.amount_label}
		</label>
		<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
			{$i18n.create.currency_label}
		</span>
	</div>
	<div class="flex items-center gap-[10px]">
		<TextInput id="amount" bind:value placeholder="0.5" inputmode="decimal" variant="active" />
		<span
			class="border-primary-stroke text-primary-stroke rounded-input flex h-[41px] shrink-0 items-center px-[14px] font-sans text-[14px]"
		>
			{token?.symbol ?? ''}
		</span>
	</div>
	{#if token === undefined && $tokenFailedStore}
		<p class="text-danger text-body2" role="alert">{$i18n.create.currency_error}</p>
	{/if}
</div>
