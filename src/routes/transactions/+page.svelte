<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import DealCard from '$lib/components/DealCard.svelte';
	import DealCardActions from '$lib/components/DealCardActions.svelte';
	import DealListSkeleton from '$lib/components/DealListSkeleton.svelte';
	import DisputeCard from '$lib/components/DisputeCard.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import { dealsLoaded } from '$lib/derived/deals.derived';
	import { disputesLoaded } from '$lib/derived/disputes.derived';
	import { userPrincipal } from '$lib/derived/user.derived';
	import { TransactionsTabs, type TransactionsTabName } from '$lib/enums/transactions-tab';
	import { dealsStore } from '$lib/stores/deals.store';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { dealToken, sideOf, signedAmount } from '$lib/utils/deal.utils';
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

	// Pending → freshest first (latest creation up top). Active → most
	// urgent first (closest to expiry up top, so the user reacts before
	// `expires_at_ns` triggers the auto-refund).
	const compareBigInt = (a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0);

	let visibleDeals = $derived.by(() => {
		const filtered = dealsInTransactionsTab({ deals: $dealsStore, tab, principal: $userPrincipal });
		switch (tab) {
			case 'pending':
				return filtered.sort((a, b) => compareBigInt(b.created_at_ns, a.created_at_ns));
			case 'active':
				return filtered.sort((a, b) => compareBigInt(a.expires_at_ns, b.expires_at_ns));
			default:
				return filtered;
		}
	});
	let visibleDisputes = $derived(disputesInTransactionsTab($disputesStore));

	let counts = $derived(
		transactionsTabCounts({
			deals: $dealsStore,
			disputes: $disputesStore,
			principal: $userPrincipal
		})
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

	$effect(() => {
		emit({ message: 'pandameReloadDeals' });
	});

	let emptyDescription = $derived.by(() => {
		switch (tab) {
			case 'pending':
				return $i18n.transactions.empty_pending;
			case 'active':
				return $i18n.transactions.empty_active;
			case 'disputed':
				return $i18n.transactions.empty_disputed;
		}
	});

	let listLoaded = $derived(tab === 'disputed' ? $disputesLoaded : $dealsLoaded);
	let listEmpty = $derived(
		tab === 'disputed' ? visibleDisputes.length === 0 : visibleDeals.length === 0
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
	{:else if tab === 'disputed'}
		<ul class="flex flex-col gap-[16px]">
			{#each visibleDisputes as dispute, i (dispute.id)}
				{@const deal = $dealsStore?.find(({ id }) => id === dispute.deal_id)}
				<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
					<DisputeCard
						{dispute}
						href={`/deals/${dispute.deal_id}/dispute`}
						amount={deal === undefined
							? undefined
							: signedAmount(deal, sideOf(deal, $userPrincipal))}
						token={deal === undefined ? undefined : dealToken(deal)}
					/>
				</li>
			{/each}
		</ul>
	{:else}
		<!-- A new list per tab: the cards of the tab the user left must not fade over it. -->
		{#key tab}
			<ul class="flex flex-col gap-[16px]">
				{#each visibleDeals as deal, i (deal.id)}
					<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
						<DealCard
							{deal}
							href={`/deals/${deal.id}`}
							showPanelSize={tab === TransactionsTabs.Pending}
						>
							{#snippet actions()}
								<DealCardActions {deal} />
							{/snippet}
						</DealCard>
					</li>
				{/each}
			</ul>
		{/key}
	{/if}
</Sheet>

<AppBottomNav />
