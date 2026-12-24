<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import { Principal } from '@icp-sdk/core/principal';
	import type { Snippet } from 'svelte';
	import Countdown from '$lib/components/Countdown.svelte';
	import DealStatusIcon from '$lib/components/DealStatusIcon.svelte';
	import Money from '$lib/components/Money.svelte';
	import { clockStore } from '$lib/stores/clock.store';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { userStore } from '$lib/stores/user.store';
	import type { Deal } from '$lib/types/deal';
	import {
		closedAtNs,
		dealCountdown,
		dealDispute,
		dealStatus,
		dealTitle,
		dealToken,
		isTerminal,
		sideOf,
		signedAmount
	} from '$lib/utils/deal.utils';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		deal: Deal;
		href?: string;
		/** Optional bottom-of-card snippet (e.g. Approve / Decline). */
		actions?: Snippet;
		/** Show the dispute panel size: the consenting party should see it before tapping Approve. */
		showPanelSize?: boolean;
	}

	let { deal, href, actions, showPanelSize = false }: Props = $props();

	let panelSize = $derived(fromNullable(deal.panel_size));

	let principal = $derived(parsePrincipal($userStore?.key));
	let mySide = $derived(sideOf(deal, principal));
	let status = $derived(dealStatus(deal));

	let title = $derived(dealTitle(deal, $i18n));
	let closed = $derived(isTerminal(status));
	// The list poll loads disputes with deals, so a card reads the store and never fetches.
	let countdown = $derived(
		dealCountdown({
			deal,
			dispute: dealDispute(deal, $disputesStore),
			nowNs: $clockStore,
			t: $i18n
		})
	);
	let closedAt = $derived.by(() => {
		const ns = closedAtNs(deal);

		return ns === undefined ? undefined : nsToDate(ns);
	});

	let amount = $derived(signedAmount(deal, mySide));
	let token = $derived(dealToken(deal));

	function parsePrincipal(text: string | undefined): Principal | undefined {
		if (text === undefined || text.length === 0) {
			return undefined;
		}

		try {
			return Principal.fromText(text);
		} catch {
			return undefined;
		}
	}
</script>

<!-- Title bar is inset so it reads as a label inside the card, not an edge-to-edge banner. -->
{#snippet summary()}
	<header
		class="bg-primary-stroke text-default-inverse mx-[11px] mt-[11px] flex h-[24px] items-center justify-between rounded-[4px] px-[10px]"
	>
		<span class="font-sans text-[12px] leading-none font-semibold tracking-[0.48px]">{title}</span>
		<DealStatusIcon {status} />
	</header>

	<div class="flex items-baseline justify-between px-[18px] pt-[14px]">
		<span class="text-default font-sans text-[16px] font-medium">
			{token.name}
		</span>
		<Money {amount} {token} colorize signed size="md" />
	</div>

	{#if !closed}
		<div class="flex items-center justify-between px-[18px] pt-[4px] pb-[14px]">
			{#if countdown !== undefined}
				{#key countdown.label}
					<span class="text-default motion-safe:animate-pop font-sans text-[14px] font-normal">
						{countdown.label}
					</span>
					<span class="motion-safe:animate-pop">
						<Countdown expiresAtNs={countdown.deadlineNs} />
					</span>
				{/key}
			{/if}
		</div>
	{:else}
		<div
			class="motion-safe:animate-pop flex items-center justify-between px-[18px] pt-[4px] pb-[14px]"
		>
			<span class="text-default font-sans text-[14px] font-normal">
				{$i18n.detail.closed_at}
			</span>
			{#if closedAt !== undefined}
				<time class="text-default font-sans text-[14px]" datetime={closedAt.toISOString()}>
					{closedAt.toLocaleDateString()}
				</time>
			{:else}
				<span class="text-default font-sans text-[14px]">{$i18n.deals.row.none}</span>
			{/if}
		</div>
	{/if}

	{#if showPanelSize}
		<div class="flex items-center justify-between px-[18px] pb-[12px]">
			<span class="text-muted font-sans text-[12px] font-normal">
				{$i18n.deals.row.panel_size}
			</span>
			<span class="text-default font-sans text-[12px] font-medium tabular-nums">
				{#if panelSize !== undefined}
					{$i18n.deals.row.panel_size_value.replace('{n}', String(panelSize))}
				{:else}
					{$i18n.deals.row.panel_size_default}
				{/if}
			</span>
		</div>
	{/if}
{/snippet}

<!-- The link wraps the summary only: action buttons inside it would also open the deal. -->
<article
	data-tid="deal-card"
	class="bg-bg-elevated shadow-deal-card overflow-hidden rounded-[10px] {href !== undefined
		? 'transition-shadow hover:shadow-md'
		: ''}"
>
	{#if href !== undefined}
		<a {href} class="block">
			{@render summary()}
		</a>
	{:else}
		{@render summary()}
	{/if}

	{#if actions}
		<div class="flex items-center gap-[16px] px-[18px] pb-[12px]">
			{@render actions()}
		</div>
	{/if}
</article>
