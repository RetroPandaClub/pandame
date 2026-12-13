<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import Countdown from '$lib/components/Countdown.svelte';
	import { DealStatuses } from '$lib/enums/deal-status';
	import { loadDispute } from '$lib/services/dispute.services';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import { closedAtNs, dealStatus, isTerminal } from '$lib/utils/deal.utils';
	import { disputeDeadline } from '$lib/utils/dispute.utils';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		deal: Deal;
	}

	let { deal }: Props = $props();

	let status = $derived(dealStatus(deal));
	let disputed = $derived(status === DealStatuses.Disputed);
	let closed = $derived(isTerminal(status));
	let disputeId = $derived(fromNullable(deal.dispute));
	let dispute = $derived($disputesStore?.find(({ id }) => id === disputeId));
	// On a disputed deal the dispute's deadlines decide, not the deal's expiry.
	let disputeRow = $derived(dispute === undefined ? undefined : disputeDeadline(dispute, $i18n));
	// A closed deal counts down nothing: its deadline is listed as a plain date.
	let countdown = $derived(
		closed
			? undefined
			: disputed
				? disputeRow
				: { label: $i18n.deals.row.expires, deadlineNs: deal.expires_at_ns }
	);

	// The list poll may not hold this dispute yet; the deadline row needs it now.
	$effect(() => {
		if (!disputed || disputeId === undefined || dispute !== undefined) {
			return;
		}

		loadDispute({ disputeId }).catch((err) => console.error('loadDispute failed:', err));
	});
	let createdAt = $derived(nsToDate(deal.created_at_ns));
	let fundedAt = $derived.by(() => {
		const ns = fromNullable(deal.funded_at_ns);

		return ns === undefined ? undefined : nsToDate(ns);
	});
	let deadline = $derived(nsToDate(deal.expires_at_ns));
	let closedAt = $derived.by(() => {
		const ns = closedAtNs(deal);

		return ns === undefined ? undefined : nsToDate(ns);
	});
</script>

<div class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-xl border p-4">
	{#if countdown !== undefined}
		<div class="flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{countdown.label}</dt>
			<dd><Countdown expiresAtNs={countdown.deadlineNs} /></dd>
		</div>
	{/if}
	<div class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">{$i18n.detail.created_at}</dt>
		<dd class="text-body2 text-default">
			<time datetime={createdAt.toISOString()}>{createdAt.toLocaleString()}</time>
		</dd>
	</div>
	{#if fundedAt !== undefined}
		<div class="motion-safe:animate-pop flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.detail.funded_at}</dt>
			<dd class="text-body2 text-default">
				<time datetime={fundedAt.toISOString()}>{fundedAt.toLocaleString()}</time>
			</dd>
		</div>
	{/if}
	{#if closed}
		<div class="motion-safe:animate-pop flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.detail.deadline_at}</dt>
			<dd class="text-body2 text-default">
				<time datetime={deadline.toISOString()}>{deadline.toLocaleString()}</time>
			</dd>
		</div>
	{/if}
	{#if closedAt !== undefined}
		<div class="motion-safe:animate-pop flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.detail.closed_at}</dt>
			<dd class="text-body2 text-default">
				<time datetime={closedAt.toISOString()}>{closedAt.toLocaleString()}</time>
			</dd>
		</div>
	{/if}
</div>
