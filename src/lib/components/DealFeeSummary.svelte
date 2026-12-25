<script lang="ts">
	import type { CreateDeposit } from '$lib/services/deal.services';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Token } from '$lib/types/token';
	import { formatTokenAmount } from '$lib/utils/format.utils';

	interface Props {
		amount: bigint | undefined;
		/** What the creator pays, `undefined` until the fees are known. */
		deposit: CreateDeposit | undefined;
		/** A tip has no dispute reserve and no creation fee. */
		isBound: boolean;
		token: Token | undefined;
	}

	let { amount, deposit, isBound, token }: Props = $props();

	const shown = (value: bigint | undefined): string | undefined =>
		value === undefined || token === undefined ? undefined : formatTokenAmount(value, token);
</script>

<section class="flex flex-col gap-[8px]">
	<h3 class="text-default text-label font-sans font-medium tracking-[-0.32px]">
		{$i18n.create.summary_label}
	</h3>
	<dl
		class="text-default grid grid-cols-[1fr_auto] gap-y-[6px] font-sans text-[14px] font-medium tracking-[-0.28px]"
	>
		<dt>{$i18n.create.summary_amount}</dt>
		<dd class="text-right">
			{shown(amount) ?? `0 ${token?.symbol ?? ''}`}
		</dd>
		<dt>{$i18n.create.summary_fee}</dt>
		<dd class="text-right">
			{shown(deposit?.ledgerFees) ?? $i18n.deals.row.none}
		</dd>
		{#if isBound}
			<dt class="motion-safe:animate-pop">{$i18n.create.summary_dispute_reserve}</dt>
			<dd class="motion-safe:animate-pop text-right">
				{shown(deposit?.disputeReserve) ?? $i18n.deals.row.none}
			</dd>
			<dt class="motion-safe:animate-pop">{$i18n.create.summary_creation_fee}</dt>
			<dd class="motion-safe:animate-pop text-right">
				{shown(deposit?.creationFee) ?? $i18n.deals.row.none}
			</dd>
		{/if}
		<dt class="font-sans font-medium">{$i18n.create.summary_total}</dt>
		<dd class="text-right font-sans font-semibold">
			{shown(amount === undefined ? undefined : deposit?.total) ?? $i18n.deals.row.none}
		</dd>
	</dl>
</section>
