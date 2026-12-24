<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import Button from '$lib/components/Button.svelte';
	import VotePicker from '$lib/components/VotePicker.svelte';
	import type { VoteName } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';
	import type { DealSide } from '$lib/types/deal';
	import type { Dispute } from '$lib/types/dispute';
	import { voteName } from '$lib/utils/dispute.utils';

	interface Props {
		dispute: Pick<Dispute, 'payer_withdraw_proposal' | 'recipient_withdraw_proposal'>;
		side: Exclude<DealSide, 'unknown'>;
		proposal: VoteName | undefined;
		progress: boolean;
		onpropose: () => void;
		onretract: () => void;
	}

	let {
		dispute,
		side,
		proposal = $bindable(undefined),
		progress,
		onpropose,
		onretract
	}: Props = $props();

	let payers = $derived(fromNullable(dispute.payer_withdraw_proposal));
	let recipients = $derived(fromNullable(dispute.recipient_withdraw_proposal));
	let mine = $derived(side === 'payer' ? payers : recipients);
	let theirs = $derived(side === 'payer' ? recipients : payers);
</script>

<div class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-md border p-4">
	<h2 class="text-body1 text-default font-bold">{$i18n.dispute.withdraw_title}</h2>
	<p class="text-body2 text-muted">{$i18n.dispute.withdraw_description}</p>

	<dl class="grid grid-cols-2 gap-2">
		<div class="flex flex-col">
			<dt class="text-muted text-body2">{$i18n.dispute.withdraw_my_proposal}</dt>
			<dd class="text-default text-body2 font-bold">
				{mine === undefined ? $i18n.dispute.withdraw_none : voteName(mine)}
			</dd>
		</div>
		<div class="flex flex-col">
			<dt class="text-muted text-body2">{$i18n.dispute.withdraw_their_proposal}</dt>
			<dd class="text-default text-body2 font-bold">
				{theirs === undefined ? $i18n.dispute.withdraw_none : voteName(theirs)}
			</dd>
		</div>
	</dl>

	<VotePicker bind:value={proposal} excludeAbstain ariaLabel={$i18n.dispute.withdraw_picker_aria} />

	<div class="flex flex-wrap items-center gap-2">
		<Button onclick={onpropose} disabled={progress || proposal === undefined}>
			{$i18n.dispute.withdraw_propose_cta}
		</Button>
		{#if mine !== undefined}
			<Button variant="ghost" onclick={onretract} disabled={progress}>
				{$i18n.dispute.withdraw_retract_cta}
			</Button>
		{/if}
	</div>
</div>
