<script lang="ts">
	import Countdown from '$lib/components/Countdown.svelte';
	import DisputePhaseBadge from '$lib/components/DisputePhaseBadge.svelte';
	import Money from '$lib/components/Money.svelte';
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Dispute } from '$lib/types/dispute';
	import type { Token } from '$lib/types/token';
	import { disputeDeadline, livePhase } from '$lib/utils/dispute.utils';

	interface Props {
		dispute: Dispute;
		href?: string;
		/** The deal amount, signed from the caller's side; absent when the caller is not a party. */
		amount?: bigint;
		/** The deal's token, when the caller has the deal; the settlement token otherwise. */
		token?: Token;
	}

	let { dispute, href, amount, token }: Props = $props();

	let phase = $derived(livePhase(dispute, $clockStore));
	let deadline = $derived(disputeDeadline({ dispute, nowNs: $clockStore, t: $i18n }));
</script>

{#snippet body()}
	<header
		class="bg-danger text-default-inverse mx-[11px] mt-[11px] flex h-[24px] items-center justify-between rounded-[4px] px-[10px]"
	>
		<span class="font-sans text-[12px] leading-none font-semibold tracking-[0.48px]">
			{$i18n.dispute.deal_id_short.replace('{id}', dispute.deal_id.toString())}
		</span>
		<DisputePhaseBadge {phase} />
	</header>

	{#if amount !== undefined}
		<div class="motion-safe:animate-pop flex items-baseline justify-between px-[18px] pt-[14px]">
			<span class="text-default font-sans text-[16px] font-medium">
				{(token ?? $settlementToken)?.name ?? ''}
			</span>
			<Money {amount} {token} colorize signed size="md" />
		</div>
	{/if}

	<div class="pb-[14px]">
		<div class="flex items-baseline justify-between px-[18px] pt-[4px]">
			<span class="text-default font-sans text-[14px] font-normal">
				{$i18n.dispute.field_arbitration_fee}
			</span>
			<Money amount={dispute.arbitration_fee} {token} size="sm" />
		</div>

		{#if deadline !== undefined}
			<div class="flex items-center justify-between px-[18px] pt-[4px]">
				<span class="text-default font-sans text-[14px] font-normal">
					{deadline.label}
				</span>
				<Countdown expiresAtNs={deadline.deadlineNs} />
			</div>
		{/if}
	</div>
{/snippet}

{#if href !== undefined}
	<a
		{href}
		data-tid="dispute-card"
		class="bg-bg-elevated shadow-deal-card block overflow-hidden rounded-[10px] transition-shadow hover:shadow-md"
	>
		{@render body()}
	</a>
{:else}
	<article
		data-tid="dispute-card"
		class="bg-bg-elevated shadow-deal-card overflow-hidden rounded-[10px]"
	>
		{@render body()}
	</article>
{/if}
