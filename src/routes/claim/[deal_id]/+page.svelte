<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import Button from '$lib/components/Button.svelte';
	import Countdown from '$lib/components/Countdown.svelte';
	import DealStatusIcon from '$lib/components/DealStatusIcon.svelte';
	import Login from '$lib/components/Login.svelte';
	import Money from '$lib/components/Money.svelte';
	import PandaMark from '$lib/components/PandaMark.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import { DEAL_ROUTE } from '$lib/constants/routes.constants';
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { userPrincipalText, userSignedIn } from '$lib/derived/user.derived';
	import { DealStatuses } from '$lib/enums/deal-status';
	import { acceptDeal, getClaimableDeal } from '$lib/services/deal.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { userStore } from '$lib/stores/user.store';
	import type { ClaimableDeal, Deal } from '$lib/types/deal';
	import { dealStatus, dealToken, isExpired } from '$lib/utils/deal.utils';
	import { friendlyActionError } from '$lib/utils/escrow-error.utils';

	let dealId = $derived(parseDealId(page.params.deal_id ?? ''));
	let claimCode = $derived(page.url.searchParams.get('code') ?? undefined);

	let preview: ClaimableDeal | undefined = $state(undefined);
	let claimed: Deal | undefined = $state(undefined);
	let progress = $state(false);
	let loadError: string | undefined = $state(undefined);
	let claimError: string | undefined = $state(undefined);

	// `undefined` until the session is restored: reading then would preview as a guest first.
	let sessionKnown = $derived($userStore !== undefined);
	// Without a code only the deal's own parties can read it, so they have to sign in first.
	let signInFirst = $derived(sessionKnown && !$userSignedIn && claimCode === undefined);

	const reload = async () => {
		preview = undefined;
		loadError = undefined;
		claimed = undefined;
		claimError = undefined;

		if (dealId === undefined) {
			loadError = $i18n.detail.not_found;

			return;
		}

		if (!sessionKnown || signInFirst) {
			return;
		}

		// An answer for whoever was here before must not show to whoever is here now.
		const reader = $userPrincipalText;

		try {
			const loaded = await getClaimableDeal({ dealId, claimCode });

			if (reader === $userPrincipalText) {
				preview = loaded;
			}
		} catch (err) {
			if (reader === $userPrincipalText) {
				loadError = friendlyActionError(err, $i18n, $settlementToken);
			}
		}
	};

	$effect(() => {
		reload();
	});

	const claim = async () => {
		if (dealId === undefined) {
			return;
		}

		progress = true;
		claimError = undefined;

		const claimant = $userPrincipalText;

		try {
			const accepted = await acceptDeal({ dealId, claimCode });

			if (claimant === $userPrincipalText) {
				// A two-party deal only records the signature: nothing is paid until both signed.
				if (dealStatus(accepted) !== DealStatuses.Settled) {
					await goto(DEAL_ROUTE(accepted.id));
					return;
				}

				claimed = accepted;
			}
		} catch (err) {
			if (claimant === $userPrincipalText) {
				claimError = friendlyActionError(err, $i18n, $settlementToken);
			}
			console.error('acceptDeal failed:', err);
		} finally {
			progress = false;
		}
	};

	let title = $derived.by((): string | undefined => {
		const p = preview;

		return p === undefined
			? undefined
			: (fromNullable(p.title) ?? $i18n.claim.preview_title_fallback);
	});

	let note = $derived.by((): string | undefined => {
		const p = preview;

		return p === undefined ? undefined : fromNullable(p.note);
	});

	function parseDealId(text: string): bigint | undefined {
		try {
			return BigInt(text);
		} catch {
			return undefined;
		}
	}
</script>

<svelte:head>
	<title>{$i18n.claim.title} · {$i18n.layout.title}</title>
</svelte:head>

<BrandHeader title={$i18n.claim.title}>
	{#snippet leading()}
		<BrandHeaderBackButton onclick={() => goto('/')} />
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-6 pt-6 pb-10" class="gap-5">
	{#if signInFirst}
		<div class="flex flex-1 flex-col items-center justify-center gap-6 text-center">
			<PandaMark size="lg" />
			<h2 class="text-h6 text-default font-bold">{$i18n.claim.signin_title}</h2>
			<p class="text-body1 text-muted">{$i18n.claim.signin_description}</p>
			<Login fullWidth />
		</div>
	{:else if loadError !== undefined}
		<div class="border-danger/40 bg-danger/10 flex flex-col gap-3 rounded-xl border p-5">
			<h2 class="text-h6 text-default font-bold">{$i18n.claim.load_error_title}</h2>
			<p class="text-body2 text-default">{loadError}</p>
			<Button variant="secondary" onclick={reload}>{$i18n.core.text.try_again}</Button>
			{#if !$userSignedIn}
				<Login fullWidth />
			{/if}
		</div>
	{:else if claimed !== undefined}
		<div class="flex flex-col items-center gap-5 text-center">
			<PandaMark size="lg" />
			<h2 class="text-h5 text-success font-bold">{$i18n.claim.settled_title}</h2>
			<p class="text-body1 text-default">{$i18n.claim.settled_description}</p>

			<dl
				class="border-success/40 bg-success/5 flex w-full flex-col gap-2 rounded-xl border p-4 text-left"
			>
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.deals.row.amount}</dt>
					<dd class="flex items-baseline gap-2">
						<span class="text-body2 text-muted">{dealToken(claimed).name}</span>
						<Money amount={claimed.amount} token={dealToken(claimed)} size="lg" />
					</dd>
				</div>
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.claim.status_field}</dt>
					<dd><DealStatusIcon status={dealStatus(claimed)} /></dd>
				</div>
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.claim.deal_field}</dt>
					<dd class="text-default font-mono">#{claimed.id.toString()}</dd>
				</div>
			</dl>

			<Button fullWidth onclick={() => goto('/')}>{$i18n.core.text.open_dashboard}</Button>
		</div>
	{:else if preview !== undefined}
		<div
			class="border-border-soft bg-bg-elevated shadow-primary/5 flex flex-col gap-3 rounded-xl border p-5 shadow-sm"
		>
			<header class="flex items-start justify-between gap-3">
				<h2 class="text-h6 text-default font-bold">{title}</h2>
				<DealStatusIcon status={dealStatus(preview)} />
			</header>

			{#if note !== undefined}
				<p class="text-body1 text-default">{note}</p>
			{/if}

			<dl class="border-border-soft flex flex-col gap-2 border-t pt-3">
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.deals.row.amount}</dt>
					<dd class="flex items-baseline gap-2">
						<span class="text-body2 text-muted">{dealToken(preview).name}</span>
						<Money amount={preview.amount} token={dealToken(preview)} size="lg" />
					</dd>
				</div>
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.deals.row.expires}</dt>
					<dd><Countdown expiresAtNs={preview.expires_at_ns} /></dd>
				</div>
				<div class="flex items-baseline justify-between">
					<dt class="text-body2 text-muted">{$i18n.deals.row.recipient}</dt>
					<dd class="text-body2 text-default">
						{preview.is_recipient_bound ? $i18n.claim.recipient_bound : $i18n.claim.recipient_open}
					</dd>
				</div>
			</dl>
		</div>

		{#if claimCode === undefined}
			<p
				class="border-warning/40 bg-warning/10 text-body2 text-default rounded-md border p-3"
				role="note"
			>
				{$i18n.claim.missing_code}
			</p>
		{/if}

		{#if claimError !== undefined}
			<p
				class="border-danger bg-danger/10 text-body2 text-danger rounded-md border p-3"
				role="alert"
			>
				{claimError}
			</p>
		{/if}

		<!-- A settled tip keeps its button: the preview does not say who was paid, the claim does. -->
		{#if dealStatus(preview) !== DealStatuses.Funded && dealStatus(preview) !== DealStatuses.Settled}
			<p class="text-body2 text-muted" role="note">{$i18n.errors.not_claimable}</p>
		{:else if isExpired(preview, $clockStore)}
			<p class="text-body2 text-muted" role="note">{$i18n.errors.deal_expired}</p>
		{:else if !$userSignedIn}
			<p class="text-body2 text-muted">{$i18n.claim.signin_description}</p>
			<Login fullWidth />
		{:else}
			<Button onclick={claim} loading={progress} fullWidth>
				{$i18n.claim.submit}
			</Button>
		{/if}
	{:else}
		<p class="text-body2 text-muted" aria-live="polite">{$i18n.claim.loading_preview}</p>
	{/if}
</Sheet>

{#if progress}
	<Backdrop spinner />
{/if}
