<script lang="ts">
	import UploadCTA from '$lib/components/UploadCTA.svelte';
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { userPrincipal } from '$lib/derived/user.derived';
	import { ConsentStates, DealStatuses, SignatureStates } from '$lib/enums/deal-status';
	import {
		cancelDeal,
		consentDeal,
		rejectDeal,
		signNo,
		signYes
	} from '$lib/services/deal.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import {
		canSign,
		consentOf,
		dealStatus,
		isExpired,
		sideOf,
		signatureOf
	} from '$lib/utils/deal.utils';
	import { friendlyActionError } from '$lib/utils/escrow-error.utils';
	import { emit } from '$lib/utils/events.utils';

	interface Props {
		deal: Deal;
	}

	let { deal }: Props = $props();

	let progress = $state(false);
	let error: string | undefined = $state(undefined);

	let side = $derived(sideOf(deal, $userPrincipal));
	let status = $derived(dealStatus(deal));
	let expired = $derived(isExpired(deal, $clockStore));
	let hasSigned = $derived(
		[SignatureStates.Yes, SignatureStates.No].some((state) => state === signatureOf(deal, side))
	);

	const run = (action: () => Promise<Deal>) => async () => {
		progress = true;
		error = undefined;

		try {
			await action();
		} catch (err) {
			// The deal may have moved on, or the canister kept part of the action: read it again.
			emit({ message: 'pandameReloadDeals' });
			error = friendlyActionError(err, $i18n, $settlementToken);
			console.error('Deal card action failed:', err);
		} finally {
			progress = false;
		}
	};
</script>

{#snippet button(label: string, tone: string, action: () => Promise<Deal>)}
	<button
		type="button"
		onclick={run(action)}
		disabled={progress}
		class="text-default-inverse press-spring flex h-[24px] items-center justify-center rounded-[5px] font-sans text-[10px] font-semibold hover:opacity-90 disabled:cursor-wait disabled:opacity-60 {tone}"
	>
		{label}
	</button>
{/snippet}

<div class="flex w-full flex-wrap items-center gap-x-[16px] gap-y-[8px]">
	{#if status === DealStatuses.Created}
		{#if consentOf(deal, side) === ConsentStates.Pending}
			{#if !expired}
				{@render button($i18n.deals.actions.consent, 'bg-success w-[58px]', () =>
					consentDeal({ deal })
				)}
			{/if}
			{@render button($i18n.deals.actions.reject, 'bg-danger w-[58px]', () =>
				rejectDeal({ dealId: deal.id })
			)}
		{:else}
			{@render button($i18n.deals.actions.cancel, 'bg-danger w-[58px]', () =>
				cancelDeal({ dealId: deal.id })
			)}
		{/if}
	{:else if canSign(deal, side, $clockStore)}
		{@render button($i18n.deals.actions.confirm_completion, 'bg-success flex-1 px-[12px]', () =>
			signYes({ dealId: deal.id })
		)}
		{@render button($i18n.deals.actions.reject_completion, 'bg-danger flex-1 px-[12px]', () =>
			signNo({ dealId: deal.id })
		)}
	{:else if hasSigned}
		<UploadCTA label={$i18n.create.upload_cta} caption={$i18n.create.upload_caption} />
	{/if}

	{#if error !== undefined}
		<p class="text-danger text-body2 w-full" role="alert">{error}</p>
	{/if}
</div>
