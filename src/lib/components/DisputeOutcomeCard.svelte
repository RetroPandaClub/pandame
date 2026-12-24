<script lang="ts">
	import { DisputeOutcomes, Votes } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';
	import type { DisputeOutcome } from '$lib/types/dispute';
	import { outcomeName, tallyOf, voteName, withdrawnVote } from '$lib/utils/dispute.utils';

	interface Props {
		outcome: DisputeOutcome;
	}

	let { outcome }: Props = $props();

	let name = $derived(outcomeName(outcome));
	let tally = $derived(tallyOf(outcome));
	// The verdict both parties agreed on, when they settled without the panel.
	let agreed = $derived.by(() => {
		const vote = withdrawnVote(outcome);

		return vote === undefined ? undefined : voteName(vote);
	});
</script>

<div
	class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-md border p-4"
	role="status"
>
	<h2 class="text-body1 text-default font-bold">
		{$i18n.dispute.resolved_title}
	</h2>
	<p class="text-body2 text-default">
		{#if name === DisputeOutcomes.Settled}
			{$i18n.dispute.outcome_settled}
		{:else if name === DisputeOutcomes.Refunded}
			{$i18n.dispute.outcome_refunded}
		{:else if agreed === Votes.ConcludedCorrectly}
			{$i18n.dispute.outcome_withdrawn_settled}
		{:else if agreed !== undefined}
			{$i18n.dispute.outcome_withdrawn_refunded}
		{/if}
	</p>
	{#if tally !== undefined}
		<dl
			class="text-default grid grid-cols-3 gap-2 font-sans text-[14px] font-medium tracking-[-0.28px]"
		>
			<div class="flex flex-col items-center">
				<dt class="text-muted text-body2">{$i18n.dispute.vote_cc_title}</dt>
				<dd class="text-h6 font-bold">{tally.cc}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-muted text-body2">{$i18n.dispute.vote_ic_title}</dt>
				<dd class="text-h6 font-bold">{tally.ic}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-muted text-body2">{$i18n.dispute.vote_abstain_title}</dt>
				<dd class="text-h6 font-bold">{tally.abstain}</dd>
			</div>
		</dl>
	{/if}
</div>
