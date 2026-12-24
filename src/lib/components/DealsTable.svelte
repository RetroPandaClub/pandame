<script lang="ts">
	import DealCard from '$lib/components/DealCard.svelte';
	import DealListSkeleton from '$lib/components/DealListSkeleton.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import { dealsLoaded } from '$lib/derived/deals.derived';
	import type { DealFilter } from '$lib/enums/deal-filter';
	import { dealsStore } from '$lib/stores/deals.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { matchesDealFilter } from '$lib/utils/deal.utils';
	import { closeGap, fadeOut, riseIn } from '$lib/utils/motion.utils';

	interface Props {
		filter?: DealFilter;
	}

	let { filter = 'all' }: Props = $props();

	let visibleDeals = $derived(
		($dealsStore ?? []).filter((deal) => matchesDealFilter(deal, filter))
	);
</script>

<section class="flex flex-col gap-3" aria-label={$i18n.deals.list_aria}>
	{#if !$dealsLoaded}
		<DealListSkeleton />
	{:else if visibleDeals.length === 0}
		<EmptyState title={$i18n.deals.empty_title} description={$i18n.deals.empty_description} />
	{:else}
		<ul class="flex flex-col gap-3">
			{#each visibleDeals as deal, i (deal.id)}
				<li in:riseIn|global={{ index: i }} out:fadeOut animate:closeGap>
					<DealCard {deal} href={`/deals/${deal.id}`} />
				</li>
			{/each}
		</ul>
	{/if}
</section>
