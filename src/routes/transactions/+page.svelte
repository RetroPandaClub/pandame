<script lang="ts">
	import { Principal } from '@icp-sdk/core/principal';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import DealCard from '$lib/components/DealCard.svelte';
	import DealListSkeleton from '$lib/components/DealListSkeleton.svelte';
	import DisputeCard from '$lib/components/DisputeCard.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import UploadCTA from '$lib/components/UploadCTA.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import { DEAL_ROUTE, DISPUTE_ROUTE } from '$lib/constants/routes.constants';
	import { dealsLoaded } from '$lib/derived/deals.derived';
	import { disputesLoaded } from '$lib/derived/disputes.derived';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { ConsentStates, SignatureStates } from '$lib/enums/deal-status';
	import { TransactionsTabs, type TransactionsTabName } from '$lib/enums/transactions-tab';
	import {
		cancelDeal,
		consentDeal,
		rejectDeal,
		signNo,
		signYes
	} from '$lib/services/deal.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { dealsStore } from '$lib/stores/deals.store';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import {
		consentState,
		dealToken,
		isExpired,
		sideOf,
		signatureState,
		signedAmount
	} from '$lib/utils/deal.utils';
	import { emit } from '$lib/utils/events.utils';
	import { closeGap, fadeOut, riseIn } from '$lib/utils/motion.utils';
	import {
		dealsInTransactionsTab,
		disputesInTransactionsTab,
		isTransactionsTab,
		transactionsTabCounts
	} from '$lib/utils/transactions.utils';

	// Stale `?tab=` links (including the legacy `?tab=created`) fall back to the default.
	const initialTab = (): TransactionsTabName => {
		const raw = page.url.searchParams.get('tab');
		return isTransactionsTab(raw) ? raw : TransactionsTabs.Pending;
	};

	let tab: TransactionsTabName = $state(initialTab());

	// Keep the tab in the URL, so coming back to this page (browser back or the
	// iOS edge swipe) reopens the tab the user left. A replacing, non-resetting
	// navigation: no new history entry, no scroll or focus jump. Not `shallow`:
	// going back to a shallow entry from another page renders the wrong page.
	const rememberTab = (next: TransactionsTabName) => {
		const url = new URL(page.url.href);
		url.searchParams.set('tab', next);
		goto(url, { replace: true, reset: false });
	};

	let principal = $derived.by(() => {
		const text = $userPrincipalText;
		if (text === undefined || text.length === 0) {
			return undefined;
		}
		try {
			return Principal.fromText(text);
		} catch {
			return undefined;
		}
	});

	// Pending → freshest first (latest creation up top). Active → most
	// urgent first (closest to expiry up top, so the user reacts before
	// `expires_at_ns` triggers the auto-refund).
	const compareBigInt = (a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0);

	let visibleDeals = $derived.by(() => {
		const filtered = dealsInTransactionsTab({ deals: $dealsStore, tab, principal });
		switch (tab) {
			case TransactionsTabs.Pending:
				return filtered.sort((a, b) => compareBigInt(b.created_at_ns, a.created_at_ns));
			case TransactionsTabs.Active:
				return filtered.sort((a, b) => compareBigInt(a.expires_at_ns, b.expires_at_ns));
			default:
				return filtered;
		}
	});
	let visibleDisputes = $derived(disputesInTransactionsTab($disputesStore));

	let counts = $derived(
		transactionsTabCounts({ deals: $dealsStore, disputes: $disputesStore, principal })
	);

	const tabOf = (id: TransactionsTabName, label: string) => ({
		id,
		label,
		count: counts[id],
		ariaLabel:
			counts[id] > 0
				? $i18n.transactions.tab_count
						.replace('{label}', label)
						.replace('{count}', String(counts[id]))
				: undefined
	});

	// `undefined` when the viewer isn't a party (public preview); the
	// card just won't expose any inline actions.
	const myConsentOf = (deal: Deal) => {
		const side = sideOf(deal, principal);
		if (side === 'unknown') {
			return undefined;
		}
		return side === 'payer'
			? consentState(deal.payer_consent)
			: consentState(deal.recipient_consent);
	};

	const theirConsentOf = (deal: Deal) => {
		const side = sideOf(deal, principal);
		if (side === 'unknown') {
			return undefined;
		}
		return side === 'payer'
			? consentState(deal.recipient_consent)
			: consentState(deal.payer_consent);
	};

	const mySignatureOf = (deal: Deal) => {
		const side = sideOf(deal, principal);
		if (side === 'unknown') {
			return undefined;
		}
		return side === 'payer'
			? signatureState(deal.payer_signature)
			: signatureState(deal.recipient_signature);
	};

	$effect(() => {
		emit({ message: 'pandameReloadDeals' });
	});

	const onConsent = (deal: Deal) => async () => {
		try {
			await consentDeal({ deal });
		} catch (err) {
			console.error('Failed to consent deal:', err);
		}
	};

	const onReject = (deal: Deal) => async () => {
		try {
			await rejectDeal({ dealId: deal.id });
		} catch (err) {
			console.error('Failed to reject deal:', err);
		}
	};

	const onCancel = (deal: Deal) => async () => {
		try {
			await cancelDeal({ dealId: deal.id });
		} catch (err) {
			console.error('Failed to cancel deal:', err);
		}
	};

	const onSignYes = (deal: Deal) => async () => {
		try {
			await signYes({ dealId: deal.id });
		} catch (err) {
			console.error('Failed to confirm completion:', err);
		}
	};

	const onSignNo = (deal: Deal) => async () => {
		try {
			await signNo({ dealId: deal.id });
		} catch (err) {
			console.error('Failed to reject completion:', err);
		}
	};

	let emptyDescription = $derived.by(() => {
		switch (tab) {
			case TransactionsTabs.Pending:
				return $i18n.transactions.empty_pending;
			case TransactionsTabs.Active:
				return $i18n.transactions.empty_active;
			case TransactionsTabs.Disputed:
				return $i18n.transactions.empty_disputed;
		}
	});

	let listLoaded = $derived(tab === TransactionsTabs.Disputed ? $disputesLoaded : $dealsLoaded);
	let listEmpty = $derived(
		tab === TransactionsTabs.Disputed ? visibleDisputes.length === 0 : visibleDeals.length === 0
	);
</script>

<svelte:head>
	<title>{$i18n.transactions.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.transactions.title}>
	{#snippet trailing()}
		<UserPrincipalBadge />
	{/snippet}

	<Tabs
		bind:value={tab}
		onchange={rememberTab}
		ariaLabel={$i18n.transactions.tabs_aria}
		tabs={[
			tabOf(TransactionsTabs.Pending, $i18n.transactions.tab_pending),
			tabOf(TransactionsTabs.Active, $i18n.transactions.tab_active),
			tabOf(TransactionsTabs.Disputed, $i18n.transactions.tab_disputed)
		]}
	/>
</BrandHeader>

<Sheet paddingClass="px-[19px] pt-[26px] pb-[120px]" class="gap-[16px]">
	{#if !listLoaded}
		<DealListSkeleton />
	{:else if listEmpty}
		<EmptyState title={$i18n.transactions.empty_title} description={emptyDescription} />
	{:else if tab === TransactionsTabs.Disputed}
		<ul class="flex flex-col gap-[16px]">
			{#each visibleDisputes as dispute, i (dispute.id)}
				{@const deal = $dealsStore?.find(({ id }) => id === dispute.deal_id)}
				<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
					<DisputeCard
						{dispute}
						href={DISPUTE_ROUTE(dispute.deal_id)}
						amount={deal === undefined ? undefined : signedAmount(deal, sideOf(deal, principal))}
						token={deal === undefined ? undefined : dealToken(deal)}
					/>
				</li>
			{/each}
		</ul>
	{:else if tab === TransactionsTabs.Pending}
		<ul class="flex flex-col gap-[16px]">
			{#each visibleDeals as deal, i (deal.id)}
				<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
					<DealCard {deal} href={DEAL_ROUTE(deal.id)} showPanelSize>
						{#snippet actions()}
							{#if myConsentOf(deal) === ConsentStates.Pending}
								{#if !isExpired(deal, $clockStore)}
									<button
										type="button"
										onclick={onConsent(deal)}
										class="bg-success text-default-inverse press-spring flex h-[24px] w-[58px] items-center justify-center rounded-[5px] font-sans text-[10px] font-semibold hover:opacity-90"
									>
										{$i18n.deals.actions.consent}
									</button>
								{/if}
								<button
									type="button"
									onclick={onReject(deal)}
									class="bg-danger text-default-inverse press-spring flex h-[24px] w-[58px] items-center justify-center rounded-[5px] font-sans text-[10px] font-semibold hover:opacity-90"
								>
									{$i18n.deals.actions.reject}
								</button>
							{:else if theirConsentOf(deal) === ConsentStates.Pending}
								<button
									type="button"
									onclick={onCancel(deal)}
									class="bg-danger text-default-inverse press-spring flex h-[24px] w-[58px] items-center justify-center rounded-[5px] font-sans text-[10px] font-semibold hover:opacity-90"
								>
									{$i18n.deals.actions.cancel}
								</button>
							{/if}
						{/snippet}
					</DealCard>
				</li>
			{/each}
		</ul>
	{:else}
		<ul class="flex flex-col gap-[16px]">
			{#each visibleDeals as deal, i (deal.id)}
				<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
					<DealCard {deal} href={DEAL_ROUTE(deal.id)}>
						{#snippet actions()}
							{#if mySignatureOf(deal) === SignatureStates.Empty}
								{#if !isExpired(deal, $clockStore)}
									<button
										type="button"
										onclick={onSignYes(deal)}
										class="bg-success text-default-inverse press-spring flex h-[24px] flex-1 items-center justify-center rounded-[5px] px-[12px] font-sans text-[10px] font-semibold hover:opacity-90"
									>
										{$i18n.deals.actions.confirm_completion}
									</button>
									<button
										type="button"
										onclick={onSignNo(deal)}
										class="bg-danger text-default-inverse press-spring flex h-[24px] flex-1 items-center justify-center rounded-[5px] px-[12px] font-sans text-[10px] font-semibold hover:opacity-90"
									>
										{$i18n.deals.actions.reject_completion}
									</button>
								{/if}
							{:else}
								<UploadCTA label={$i18n.create.upload_cta} caption={$i18n.create.upload_caption} />
							{/if}
						{/snippet}
					</DealCard>
				</li>
			{/each}
		</ul>
	{/if}
</Sheet>

<AppBottomNav />
