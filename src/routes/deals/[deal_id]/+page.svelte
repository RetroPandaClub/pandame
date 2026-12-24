<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import { Principal } from '@icp-sdk/core/principal';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import Button from '$lib/components/Button.svelte';
	import CopyablePrincipal from '$lib/components/CopyablePrincipal.svelte';
	import DealActions from '$lib/components/DealActions.svelte';
	import DealDatesCard from '$lib/components/DealDatesCard.svelte';
	import DealExpiryCard from '$lib/components/DealExpiryCard.svelte';
	import DealStatusIcon from '$lib/components/DealStatusIcon.svelte';
	import Money from '$lib/components/Money.svelte';
	import ShareLinkModal from '$lib/components/ShareLinkModal.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { DealStatuses, SignatureStates, type SignatureState } from '$lib/enums/deal-status';
	import { watchDeal, type DealWatch } from '$lib/services/deal-refresh.services';
	import { getDeal } from '$lib/services/deal.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { dealsStore } from '$lib/stores/deals.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal, DealSide } from '$lib/types/deal';
	import {
		consentState,
		dealStatus,
		dealTitle,
		dealToken,
		isClaimableTip,
		sideOf,
		signatureState
	} from '$lib/utils/deal.utils';

	let dealId = $derived(parseDealId(page.params.deal_id ?? ''));
	let deal: Deal | undefined = $state(undefined);
	let progress = $state(false);
	let loadError: string | undefined = $state(undefined);
	let shareOpen = $state(false);
	let watch: DealWatch | undefined;

	const reload = async () => {
		if (dealId === undefined) {
			loadError = $i18n.detail.not_found;

			return;
		}

		progress = true;
		loadError = undefined;

		try {
			deal = await getDeal({ dealId });
			dealsStore.upsert(deal);
		} catch (err) {
			loadError = err instanceof Error ? err.message : String(err);
			console.error('getDeal failed:', err);
		} finally {
			progress = false;
		}
	};

	$effect(() => {
		reload();
	});

	// The other party, the expiry rules or a dispute can move the deal on
	// while this page is open.
	$effect(() => {
		if (dealId === undefined) {
			return;
		}

		watch = watchDeal({
			dealId,
			ondeal: (fresh) => {
				deal = fresh;
				loadError = undefined;
			}
		});

		return watch.stop;
	});

	let principal = $derived(parsePrincipal($userPrincipalText));
	let mySide: DealSide = $derived(deal !== undefined ? sideOf(deal, principal) : 'unknown');
	let status = $derived(deal !== undefined ? dealStatus(deal) : undefined);
	// The id comes from the route, so the title is right before the deal loads.
	let title = $derived(
		dealId === undefined
			? $i18n.detail.title.replace('{id}', '?')
			: dealTitle(deal ?? { id: dealId }, $i18n)
	);
	let note = $derived.by(() => (deal === undefined ? undefined : fromNullable(deal.note)));
	let payer = $derived.by(() => (deal === undefined ? undefined : fromNullable(deal.payer)));
	let recipient = $derived.by(() =>
		deal === undefined ? undefined : fromNullable(deal.recipient)
	);
	// Every deal carries a claim code, but only an open tip can still be claimed.
	let canShareClaim = $derived(deal !== undefined && isClaimableTip(deal, $clockStore));
	// `panel_size` is `Option<u32>` on `DealView` (verbatim from
	// `Deal.panel_size`): `Some(n)` means the creator pinned `n` at
	// `create_deal` time; `None` means "use whatever
	// `DisputeConfig.panel_size` is current at `open_dispute`". We
	// surface both shapes so the counterparty sees the committed term
	// before consenting.
	let panelSize = $derived.by(() =>
		deal === undefined ? undefined : fromNullable(deal.panel_size)
	);

	let payerSignature = $derived.by(() =>
		deal === undefined ? undefined : signatureState(deal.payer_signature)
	);
	let recipientSignature = $derived.by(() =>
		deal === undefined ? undefined : signatureState(deal.recipient_signature)
	);

	// Fires only when exactly one side has signed on a `Funded` bound deal.
	let waitingOnPayer = $derived(
		status === DealStatuses.Funded &&
			recipientSignature !== undefined &&
			recipientSignature !== SignatureStates.Empty &&
			payerSignature === SignatureStates.Empty
	);
	let waitingOnRecipient = $derived(
		status === DealStatuses.Funded &&
			payerSignature !== undefined &&
			payerSignature !== SignatureStates.Empty &&
			recipientSignature === SignatureStates.Empty
	);

	const signatureLabel = (s: SignatureState): string => {
		switch (s) {
			case SignatureStates.Yes:
				return $i18n.detail.signature_yes;
			case SignatureStates.No:
				return $i18n.detail.signature_no;
			case SignatureStates.Empty:
				return $i18n.detail.signature_empty;
		}
	};

	function parseDealId(text: string): bigint | undefined {
		try {
			return BigInt(text);
		} catch {
			return undefined;
		}
	}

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

<svelte:head>
	<title>{title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader {title}>
	{#snippet leading()}
		<BrandHeaderBackButton onclick={() => goto('/')} />
	{/snippet}

	{#snippet trailing()}
		{#if status !== undefined}
			<DealStatusIcon {status} />
		{/if}
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-6 pt-6 pb-28" class="gap-5">
	{#if loadError !== undefined}
		<p class="border-danger bg-danger/10 text-body2 text-danger rounded-md border p-3" role="alert">
			{loadError}
		</p>
		<Button onclick={reload}>{$i18n.core.text.try_again}</Button>
	{:else if deal === undefined}
		<p class="text-body2 text-muted" aria-live="polite">{$i18n.detail.loading}</p>
	{:else}
		{@const token = dealToken(deal)}
		<div
			class="border-border-soft bg-bg-soft flex items-center justify-between rounded-xl border p-4"
		>
			<span class="text-body1 text-default font-semibold">{token.name}</span>
			<Money amount={deal.amount} {token} size="lg" />
		</div>

		<DealDatesCard {deal} />

		<DealExpiryCard {deal} />

		<div class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-xl border p-4">
			<div class="flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{$i18n.detail.counterparty_payer}</dt>
				<dd class="text-body2 text-default font-mono">
					{#if payer}
						<CopyablePrincipal principal={payer} />
					{:else}
						{$i18n.deals.row.none}
					{/if}
				</dd>
			</div>
			<div class="flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{$i18n.detail.counterparty_recipient}</dt>
				<dd class="text-body2 text-default font-mono">
					{#if recipient}
						<CopyablePrincipal principal={recipient} />
					{:else}
						{$i18n.deals.row.recipient_open}
					{/if}
				</dd>
			</div>
			<div class="flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{$i18n.detail.consent_payer}</dt>
				<dd class="text-body2 text-default capitalize">
					{consentState(deal.payer_consent).toLowerCase()}
				</dd>
			</div>
			<div class="flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{$i18n.detail.consent_recipient}</dt>
				<dd class="text-body2 text-default capitalize">
					{consentState(deal.recipient_consent).toLowerCase()}
				</dd>
			</div>
			<div class="flex items-baseline justify-between">
				<dt class="text-body2 text-muted">{$i18n.deals.row.your_role}</dt>
				<dd class="text-body2 text-default capitalize">{mySide}</dd>
			</div>
			<!-- A tip reserves nothing for a dispute: it cannot have one, and nobody signs it. -->
			{#if deal.fees.dispute_reserve_per_party > 0n}
				{#if payerSignature !== undefined}
					<div class="flex items-baseline justify-between">
						<dt class="text-body2 text-muted">{$i18n.detail.signature_payer}</dt>
						<dd class="text-body2 text-default">{signatureLabel(payerSignature)}</dd>
					</div>
				{/if}
				{#if recipientSignature !== undefined}
					<div class="flex items-baseline justify-between">
						<dt class="text-body2 text-muted">{$i18n.detail.signature_recipient}</dt>
						<dd class="text-body2 text-default">{signatureLabel(recipientSignature)}</dd>
					</div>
				{/if}
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.detail.panel_size}</dt>
					<dd class="text-body2 text-default">
						{#if panelSize !== undefined}
							{$i18n.detail.panel_size_value.replace('{n}', String(panelSize))}
						{:else}
							{$i18n.detail.panel_size_default}
						{/if}
					</dd>
				</div>
			{/if}
		</div>

		{#if waitingOnPayer}
			<p
				class="border-border-soft bg-bg-soft text-body2 text-default rounded-xl border px-4 py-3"
				role="status"
			>
				{$i18n.detail.waiting_on_payer}
			</p>
		{:else if waitingOnRecipient}
			<p
				class="border-border-soft bg-bg-soft text-body2 text-default rounded-xl border px-4 py-3"
				role="status"
			>
				{$i18n.detail.waiting_on_recipient}
			</p>
		{/if}

		{#if status === DealStatuses.Aborted}
			<p
				class="border-warning bg-warning/10 text-body2 text-default rounded-xl border px-4 py-3"
				role="status"
			>
				{$i18n.deals.status.aborted_description}
			</p>
		{/if}

		{#if note !== undefined}
			<div class="border-border-soft bg-bg-elevated flex flex-col gap-2 rounded-xl border p-4">
				<dt class="text-body2 text-muted">{$i18n.detail.note_label}</dt>
				<dd class="text-body1 text-default">{note}</dd>
			</div>
		{/if}

		{#if canShareClaim}
			<Button
				variant="secondary"
				fullWidth
				onclick={() => {
					shareOpen = true;
				}}
			>
				{$i18n.detail.share_cta}
			</Button>
		{/if}

		<DealActions {deal} onrefresh={() => watch?.refresh()} />
	{/if}
</Sheet>

<AppBottomNav />

{#if shareOpen && deal !== undefined}
	<ShareLinkModal
		open
		dealId={deal.id}
		claimCode={deal.claim_code}
		onclose={() => (shareOpen = false)}
	/>
{/if}

{#if progress && deal === undefined}
	<Backdrop spinner />
{/if}
