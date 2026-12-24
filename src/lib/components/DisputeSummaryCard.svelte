<script lang="ts">
	import CopyablePrincipal from '$lib/components/CopyablePrincipal.svelte';
	import Countdown from '$lib/components/Countdown.svelte';
	import { DisputePhases } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import type { Dispute } from '$lib/types/dispute';
	import { dealToken } from '$lib/utils/deal.utils';
	import { disputePhase } from '$lib/utils/dispute.utils';
	import { formatTokenAmount } from '$lib/utils/format.utils';

	interface Props {
		dispute: Dispute;
		deal: Deal;
	}

	let { dispute, deal }: Props = $props();

	let resolved = $derived(disputePhase(dispute) === DisputePhases.Resolved);

	// Seats change hands only when a round ends without a majority.
	let newRound = $derived(!resolved && dispute.replaced_arbitrators.length > 0);
</script>

<div class="border-border-soft bg-bg-elevated flex flex-col gap-2 rounded-md border p-4">
	<div class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">{$i18n.dispute.field_id}</dt>
		<dd class="text-body2 text-default font-mono">#{dispute.id.toString()}</dd>
	</div>
	<div class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">{$i18n.dispute.field_panel_size}</dt>
		<dd class="text-body2 text-default">{dispute.panel.length}</dd>
	</div>
	<div class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">{$i18n.dispute.field_arbitration_fee}</dt>
		<dd class="text-body2 text-default">
			{formatTokenAmount(dispute.arbitration_fee, dealToken(deal))}
		</dd>
	</div>
	{#if !resolved}
		<div class="flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.dispute.field_evidence_deadline}</dt>
			<dd class="text-body2 text-default">
				<Countdown expiresAtNs={dispute.evidence_deadline_ns} />
			</dd>
		</div>
		<div class="flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.dispute.field_voting_deadline}</dt>
			<dd class="text-body2 text-default">
				<Countdown expiresAtNs={dispute.voting_deadline_ns} />
			</dd>
		</div>
	{/if}
	<div class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">{$i18n.dispute.field_opened_by}</dt>
		<dd class="text-body2 text-default font-mono">
			<CopyablePrincipal principal={dispute.opened_by} />
		</dd>
	</div>
</div>

{#if newRound}
	<div
		class="border-warning/40 bg-warning/10 motion-safe:animate-pop flex flex-col gap-2 rounded-md border p-4"
		role="status"
	>
		<h2 class="text-body1 text-default font-bold">{$i18n.dispute.new_round_title}</h2>
		<p class="text-body2 text-default">{$i18n.dispute.new_round_description}</p>
	</div>
{/if}
