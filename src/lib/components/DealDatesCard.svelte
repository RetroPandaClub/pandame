<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import Countdown from '$lib/components/Countdown.svelte';
	import { DealStatuses } from '$lib/enums/deal-status';
	import { getDispute } from '$lib/services/dispute.services';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import type { Dispute } from '$lib/types/dispute';
	import {
		closedAtNs,
		dealCountdown,
		dealDispute,
		dealStatus,
		isTerminal
	} from '$lib/utils/deal.utils';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		deal: Deal;
	}

	let { deal }: Props = $props();

	let status = $derived(dealStatus(deal));
	let disputed = $derived(status === DealStatuses.Disputed);
	let closed = $derived(isTerminal(status));
	let disputeId = $derived(fromNullable(deal.dispute));
	let fetched: Dispute | undefined = $state(undefined);
	let dispute = $derived(
		dealDispute(deal, $disputesStore) ??
			(fetched === undefined ? undefined : dealDispute(deal, [fetched]))
	);
	// A closed deal counts down nothing: its deadline is listed as a plain date.
	let countdown = $derived(dealCountdown({ deal, dispute, t: $i18n }));

	// The list poll may not hold this dispute yet; the deadline row needs it now.
	// If this read fails, the row waits for the next poll.
	$effect(() => {
		if (!disputed || disputeId === undefined || dispute !== undefined) {
			return;
		}

		getDispute({ disputeId })
			.then((answer) => (fetched = answer))
			.catch((err) => console.error('getDispute failed:', err));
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
		{#key countdown.label}
			<div class="motion-safe:animate-pop flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{countdown.label}</dt>
				<dd><Countdown expiresAtNs={countdown.deadlineNs} /></dd>
			</div>
		{/key}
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
