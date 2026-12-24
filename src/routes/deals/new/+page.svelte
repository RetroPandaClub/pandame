<script lang="ts">
	import { Principal } from '@icp-sdk/core/principal';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import Button from '$lib/components/Button.svelte';
	import ExpiryPolicyPicker from '$lib/components/ExpiryPolicyPicker.svelte';
	import FormField from '$lib/components/FormField.svelte';
	import InfoLink from '$lib/components/InfoLink.svelte';
	import PanelSizePicker from '$lib/components/PanelSizePicker.svelte';
	import ShareLinkModal from '$lib/components/ShareLinkModal.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import TextInput from '$lib/components/TextInput.svelte';
	import UploadCTA from '$lib/components/UploadCTA.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import { PANEL_SIZE_DEFAULT } from '$lib/constants/dispute.constants';
	import { DEAL_ROUTE } from '$lib/constants/routes.constants';
	import { SETTLEMENT_LEDGER } from '$lib/constants/tokens.constants';
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { EXPIRY_POLICY_DEFAULT, type ExpiryPolicyName } from '$lib/enums/expiry-policy';
	import { ledgerFee } from '$lib/services/balance.services';
	import {
		createAndFundDeal,
		createDeposit,
		getFees,
		inferCreateRole
	} from '$lib/services/deal.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { tokenFailedStore } from '$lib/stores/token-failed.store';
	import type { Deal, FeeSchedule } from '$lib/types/deal';
	import { isClaimableTip } from '$lib/utils/deal.utils';
	import { friendlyActionError } from '$lib/utils/escrow-error.utils';
	import { formatTokenAmount, msToNs, parseTokenAmount } from '$lib/utils/format.utils';
	import { retryUntilLoaded } from '$lib/utils/retry.utils';

	type Mode = 'pay' | 'receive';

	// Initial tab is taken from the `side` query param so the home
	// chatbot's Pay / Receive pick lands on the matching variant.
	let mode: Mode = $state(page.url.searchParams.get('side') === 'receive' ? 'receive' : 'pay');
	let counterpartyText = $state('');
	let amountText = $state('');
	let expiryLocal = $state(defaultExpiry());
	let titleDeal = $state('');
	let agreement = $state('');
	// Pre-selected on the "Fair / Recommended" middle ring; user can
	// flip to Fast (3) or Less fast (11). The canister default
	// max_panel_size = 11 accepts the full triplet.
	let panelSize = $state<number>(PANEL_SIZE_DEFAULT);
	let expiryPolicy = $state<ExpiryPolicyName>(EXPIRY_POLICY_DEFAULT);

	let progress = $state(false);
	let error: string | undefined = $state(undefined);
	let createdDeal: Deal | undefined = $state(undefined);

	// Symbol and decimals come from the ledger; undefined until it answers.
	let token = $derived($settlementToken);

	let amount = $derived(token === undefined ? undefined : parseTokenAmount(amountText, token));
	const shown = (value: bigint | undefined): string | undefined =>
		value === undefined || token === undefined ? undefined : formatTokenAmount(value, token);
	let counterparty = $derived(parsePrincipal(counterpartyText));
	// Pay binds the counterparty as recipient, Receive as payer.
	let parties = $derived({
		recipient: mode === 'pay' ? counterparty : undefined,
		payer: mode === 'receive' ? counterparty : undefined
	});
	let role = $derived(inferCreateRole(parties));
	let expiryMs = $derived(Date.parse(expiryLocal));
	let expiryNs = $derived(Number.isFinite(expiryMs) ? msToNs(expiryMs) : undefined);

	let valid = $derived(
		amount !== undefined &&
			amount > 0n &&
			expiryNs !== undefined &&
			expiryMs > Date.now() &&
			(counterpartyText.trim().length === 0 || counterparty !== undefined)
	);

	// Anti-spam creation fee, pulled at create time by the canister for
	// every bound deal (recipient or payer pre-bound). Tips skip it.
	let isBound = $derived(role !== 'tip-create');
	let fees = $state<FeeSchedule | undefined>(undefined);

	// Loaded only once a counterparty is set: a tip has no fee to show.
	$effect(() => {
		if (!isBound || fees !== undefined) {
			return;
		}

		return retryUntilLoaded({
			name: 'the fee schedule',
			load: getFees,
			onload: (schedule) => (fees = schedule)
		});
	});

	// The transfer fee belongs to the ledger, so it is read from it.
	let transferFee = $state<bigint | undefined>(undefined);
	$effect(() =>
		retryUntilLoaded({
			name: 'the ledger fee',
			load: () => ledgerFee({ token: SETTLEMENT_LEDGER }),
			onload: (fee) => (transferFee = fee)
		})
	);

	// What the creator pays depends on the side they take; fee lines show before an amount is typed.
	let deposit = $derived.by(() => {
		if (transferFee === undefined) {
			return undefined;
		}

		const depositAmount = amount ?? 0n;

		if (role === 'tip-create') {
			return createDeposit({ role, amount: depositAmount, ledgerFee: transferFee });
		}

		return fees === undefined
			? undefined
			: createDeposit({ role, amount: depositAmount, ledgerFee: transferFee, fees });
	});
	let totalAmount = $derived(amount === undefined ? undefined : deposit?.total);

	const submit = async () => {
		if (!valid || amount === undefined || expiryNs === undefined) {
			return;
		}

		progress = true;
		error = undefined;

		try {
			const { funded } = await createAndFundDeal({
				amount,
				expires_at_ns: expiryNs,
				...parties,
				title: titleDeal.trim() || undefined,
				note: agreement.trim() || undefined,
				panelSize,
				expiryPolicy,
				token: SETTLEMENT_LEDGER
			});

			// Only a tip has a link to share; a two-party deal waits for consent on its page.
			if (!isClaimableTip(funded, $clockStore)) {
				await goto(DEAL_ROUTE(funded.id));
				return;
			}

			createdDeal = funded;
		} catch (err) {
			error = friendlyActionError(err, $i18n, token);
			console.error('Failed to create the deal:', err);
		} finally {
			progress = false;
		}
	};

	const closeShare = async () => {
		createdDeal = undefined;
		await goto('/history');
	};

	function parsePrincipal(text: string): Principal | undefined {
		if (text.trim().length === 0) {
			return undefined;
		}
		try {
			return Principal.fromText(text.trim());
		} catch {
			return undefined;
		}
	}

	function defaultExpiry(): string {
		const nowMs = Date.now();
		const tzOffsetMs = new Date(nowMs).getTimezoneOffset() * 60_000;
		const localNowMs = nowMs - tzOffsetMs;
		const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
		return new Date(localNowMs + sevenDaysMs).toISOString().slice(0, 16);
	}
</script>

<svelte:head>
	<title>{$i18n.create.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.layout.title}>
	{#snippet leading()}
		<BrandHeaderBackButton onclick={() => goto('/')} />
	{/snippet}

	{#snippet trailing()}
		<UserPrincipalBadge />
	{/snippet}

	<Tabs
		bind:value={mode}
		ariaLabel={$i18n.create.mode_aria}
		tabs={[
			{ id: 'pay', label: $i18n.create.mode_pay },
			{ id: 'receive', label: $i18n.create.mode_receive }
		]}
	/>
</BrandHeader>

<Sheet paddingClass="px-[19px] pt-[34px] pb-[140px]" class="gap-[18px] overflow-y-auto">
	<form
		class="flex flex-col gap-[18px]"
		onsubmit={(e) => {
			e.preventDefault();
			submit();
		}}
	>
		<FormField
			label={mode === 'pay' ? $i18n.create.recipient_wallet_label : $i18n.create.payer_wallet_label}
			htmlFor="counterparty"
		>
			<TextInput id="counterparty" bind:value={counterpartyText} placeholder="abcde-12345-…" />
		</FormField>

		<div class="flex flex-col gap-[8px]">
			<div class="flex items-center justify-between">
				<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
					{$i18n.create.amount_label}
				</span>
				<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
					{$i18n.create.currency_label}
				</span>
			</div>
			<div class="flex items-center gap-[10px]">
				<TextInput
					id="amount"
					bind:value={amountText}
					placeholder="0.5"
					inputmode="decimal"
					variant="active"
				/>
				<span
					class="border-primary-stroke text-primary-stroke rounded-input flex h-[41px] shrink-0 items-center px-[14px] font-sans text-[14px]"
				>
					{token?.symbol ?? ''}
				</span>
			</div>
			{#if token === undefined && $tokenFailedStore}
				<p class="text-danger text-body2" role="alert">{$i18n.create.currency_error}</p>
			{/if}
		</div>

		<FormField label={$i18n.create.expiry_label} htmlFor="expiry">
			<TextInput id="expiry" type="datetime-local" bind:value={expiryLocal} />
		</FormField>

		<div class="flex flex-col gap-[12px]">
			<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
				{$i18n.create.votes_label}
			</span>
			<PanelSizePicker bind:value={panelSize} disabled={progress} />
			<small class="text-muted text-body2">{$i18n.create.votes_panel_hint}</small>
		</div>

		{#if isBound}
			<div class="motion-safe:animate-pop">
				<ExpiryPolicyPicker bind:value={expiryPolicy} disabled={progress} />
			</div>
		{/if}

		<section class="flex flex-col gap-[8px]">
			<h3 class="text-default text-label font-sans font-medium tracking-[-0.32px]">
				{$i18n.create.summary_label}
			</h3>
			<dl
				class="text-default grid grid-cols-[1fr_auto] gap-y-[6px] font-sans text-[14px] font-medium tracking-[-0.28px]"
			>
				<dt>{$i18n.create.summary_amount}</dt>
				<dd class="text-right">
					{shown(amount) ?? `0 ${token?.symbol ?? ''}`}
				</dd>
				<dt>{$i18n.create.summary_fee}</dt>
				<dd class="text-right">
					{shown(deposit?.ledgerFees) ?? $i18n.deals.row.none}
				</dd>
				{#if isBound}
					<dt class="motion-safe:animate-pop">{$i18n.create.summary_dispute_reserve}</dt>
					<dd class="motion-safe:animate-pop text-right">
						{shown(deposit?.disputeReserve) ?? $i18n.deals.row.none}
					</dd>
					<dt class="motion-safe:animate-pop">{$i18n.create.summary_creation_fee}</dt>
					<dd class="motion-safe:animate-pop text-right">
						{shown(deposit?.creationFee) ?? $i18n.deals.row.none}
					</dd>
				{/if}
				<dt class="font-sans font-medium">{$i18n.create.summary_total}</dt>
				<dd class="text-right font-sans font-semibold">
					{shown(totalAmount) ?? $i18n.deals.row.none}
				</dd>
			</dl>
		</section>

		<FormField label={$i18n.create.title_deal_label} htmlFor="title-deal">
			<TextInput
				id="title-deal"
				bind:value={titleDeal}
				placeholder={$i18n.create.title_deal_placeholder}
			/>
		</FormField>

		<FormField label={$i18n.create.agreement_label} htmlFor="agreement-details">
			<textarea
				id="agreement-details"
				bind:value={agreement}
				placeholder={$i18n.create.agreement_placeholder}
				class="bg-bg-elevated text-default placeholder:text-subtle border-border rounded-input focus:border-primary-stroke focus:ring-primary-stroke/20 min-h-[154px] w-full resize-none border-[1.5px] px-[10px] py-[10px] font-sans text-[14px] focus:ring-2 focus:outline-none"
			></textarea>
		</FormField>

		<div class="flex flex-col gap-[8px]">
			<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
				{$i18n.create.add_documents_label}
			</span>
			<UploadCTA label={$i18n.create.upload_cta} caption={$i18n.create.upload_caption} />
		</div>

		{#if error !== undefined}
			<p class="text-danger text-body2" role="alert">{error}</p>
		{/if}

		<Button type="submit" fullWidth disabled={!valid} loading={progress}>
			{progress ? $i18n.create.submitting : $i18n.create.submit}
		</Button>

		<InfoLink label={$i18n.create.help_label} href="https://github.com/AntonioVentilii/escrow" />
	</form>
</Sheet>

<AppBottomNav />

{#if createdDeal !== undefined}
	<ShareLinkModal
		open={true}
		dealId={createdDeal.id}
		claimCode={createdDeal.claim_code}
		onclose={closeShare}
	/>
{/if}

{#if progress}
	<Backdrop spinner />
{/if}
