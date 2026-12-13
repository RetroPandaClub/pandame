<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import CopyablePrincipal from '$lib/components/CopyablePrincipal.svelte';
	import { DisputePhases, type DisputePhaseName } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Dispute } from '$lib/types/dispute';
	import { voteName } from '$lib/utils/dispute.utils';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		dispute: Pick<Dispute, 'panel' | 'replaced_arbitrators'>;
		phase: DisputePhaseName | undefined;
	}

	let { dispute, phase }: Props = $props();
</script>

<div class="border-border-soft bg-bg-elevated flex flex-col gap-2 rounded-md border p-4">
	<h2 class="text-body1 text-default font-bold">{$i18n.dispute.panel_title}</h2>
	<ul class="flex flex-col gap-2">
		{#each dispute.panel as member, idx (member.principal.toText())}
			{@const memberVote = fromNullable(member.vote)}
			{@const paidAt = fromNullable(member.paid_at_ns)}
			{@const status =
				memberVote !== undefined
					? voteName(memberVote)
					: phase === DisputePhases.Resolved
						? $i18n.dispute.panel_no_vote
						: $i18n.dispute.panel_pending}
			<li class="text-body2 text-default flex items-center justify-between">
				<span class="font-mono">
					{idx + 1}. <CopyablePrincipal principal={member.principal} />
				</span>
				<span class="text-muted">
					{#key status}
						<span class="motion-safe:animate-pop inline-block">{status}</span>
					{/key}
					{#if paidAt !== undefined}
						<span class="motion-safe:animate-pop inline-block">
							·
							<time datetime={nsToDate(paidAt).toISOString()}>{$i18n.dispute.panel_paid}</time>
						</span>
					{/if}
				</span>
			</li>
		{/each}
	</ul>

	{#if dispute.replaced_arbitrators.length > 0}
		<!-- Each no-quorum round appends to the list: replay the pop when it grows. -->
		{#key dispute.replaced_arbitrators.length}
			<div class="motion-safe:animate-pop flex flex-col gap-2">
				<h3 class="text-body2 text-default mt-2 font-bold">
					{$i18n.dispute.panel_replaced_title} ({dispute.replaced_arbitrators.length})
				</h3>
				<p class="text-body2 text-muted">{$i18n.dispute.panel_replaced_description}</p>
				<ul class="flex flex-col gap-2">
					{#each dispute.replaced_arbitrators as replaced (replaced.toText())}
						<li class="text-body2 text-muted font-mono">
							<CopyablePrincipal principal={replaced} />
						</li>
					{/each}
				</ul>
			</div>
		{/key}
	{/if}
</div>
