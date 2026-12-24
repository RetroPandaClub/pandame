<script lang="ts">
	import Backdrop from '$lib/components/Backdrop.svelte';
	import Button from '$lib/components/Button.svelte';
	import FormField from '$lib/components/FormField.svelte';
	import TextInput from '$lib/components/TextInput.svelte';
	import { SETTLEMENT_LEDGER } from '$lib/constants/tokens.constants';
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { treasuryBalance, treasuryWithdraw } from '$lib/services/treasury.services';
	import { i18n } from '$lib/stores/i18n.store';
	import { friendlyActionError } from '$lib/utils/escrow-error.utils';
	import { formatTokenAmount, parseTokenAmount } from '$lib/utils/format.utils';
	import { parsePrincipal } from '$lib/utils/parse.utils';

	let progress = $state(false);
	let error: string | undefined = $state(undefined);

	// Treasury panel: anti-spam `creation_fee` collected on every bound
	// deal accumulates in the canister-owned treasury subaccount per
	// settlement ledger. Today only one settlement token is supported;
	// multi-asset is a matter of iterating `treasuryBalance({ token })`
	// per ledger. Symbol and decimals come from the ledger.
	let treasuryToken = $derived($settlementToken);
	let treasuryAmount: bigint | undefined = $state(undefined);
	let treasuryLoading = $state(false);
	let treasuryNotice: string | undefined = $state(undefined);
	let treasuryDestText = $state('');
	let treasuryAmountText = $state('');
	let treasuryDest = $derived(parsePrincipal(treasuryDestText));
	let treasuryParsedAmount = $derived(
		treasuryToken === undefined ? undefined : parseTokenAmount(treasuryAmountText, treasuryToken)
	);

	const reloadTreasury = async () => {
		treasuryLoading = true;
		error = undefined;
		try {
			treasuryAmount = await treasuryBalance({ token: SETTLEMENT_LEDGER });
		} catch (err) {
			error = friendlyActionError(err, $i18n);
			console.error('Failed to read treasury balance:', err);
		} finally {
			treasuryLoading = false;
		}
	};

	const onTreasuryWithdraw = async () => {
		if (treasuryDest === undefined) {
			error = $i18n.admin.invalid_principal;
			return;
		}

		// The field can still change while the withdrawal runs; the notice says what was sent.
		const amount = treasuryParsedAmount;

		if (amount === undefined || amount <= 0n) {
			error = $i18n.admin.treasury_invalid_amount.replace('{symbol}', treasuryToken?.symbol ?? '');
			return;
		}

		progress = true;
		error = undefined;
		treasuryNotice = undefined;

		try {
			const block = await treasuryWithdraw({
				to: { owner: treasuryDest, subaccount: undefined },
				amount,
				token: SETTLEMENT_LEDGER
			});
			treasuryNotice = $i18n.admin.treasury_withdraw_success
				.replace(
					'{amount}',
					treasuryToken === undefined ? String(amount) : formatTokenAmount(amount, treasuryToken)
				)
				.replace('{block}', block.toString());
			treasuryDestText = '';
			treasuryAmountText = '';
			await reloadTreasury();
		} catch (err) {
			error = friendlyActionError(err, $i18n);
			console.error('Failed to withdraw from treasury:', err);
		} finally {
			progress = false;
		}
	};

	$effect(() => {
		reloadTreasury();
	});
</script>

<section
	class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-md border p-4"
	aria-labelledby="treasury-heading"
>
	<header class="flex items-center justify-between gap-2">
		<h2 id="treasury-heading" class="text-h6 text-default font-bold">
			{$i18n.admin.treasury_section}
		</h2>
		<button
			type="button"
			onclick={reloadTreasury}
			disabled={treasuryLoading}
			class="text-body2 text-primary-stroke font-medium hover:underline disabled:cursor-wait disabled:opacity-60"
		>
			{$i18n.admin.treasury_refresh_cta}
		</button>
	</header>
	<p class="text-body2 text-muted">{$i18n.admin.treasury_description}</p>
	<dl class="flex items-baseline justify-between">
		<dt class="text-body2 text-muted">
			{$i18n.admin.treasury_balance_label} ({treasuryToken?.symbol ?? ''})
		</dt>
		<dd class="text-body1 text-default font-semibold">
			{#if treasuryLoading && treasuryAmount === undefined}
				{$i18n.admin.treasury_balance_loading}
			{:else if treasuryAmount !== undefined && treasuryToken !== undefined}
				{formatTokenAmount(treasuryAmount, treasuryToken)}
			{:else}
				{$i18n.deals.row.none}
			{/if}
		</dd>
	</dl>

	<form
		class="flex flex-col gap-3"
		onsubmit={(e) => {
			e.preventDefault();
			onTreasuryWithdraw();
		}}
	>
		<FormField label={$i18n.admin.treasury_destination_label} htmlFor="treasury-dest">
			<TextInput id="treasury-dest" bind:value={treasuryDestText} placeholder="aaaaa-bb…-cc" />
		</FormField>
		<FormField label={$i18n.admin.treasury_amount_label} htmlFor="treasury-amount">
			<TextInput
				id="treasury-amount"
				bind:value={treasuryAmountText}
				inputmode="decimal"
				placeholder="0.5"
			/>
		</FormField>
		<Button
			type="submit"
			disabled={progress ||
				treasuryDest === undefined ||
				treasuryParsedAmount === undefined ||
				treasuryParsedAmount <= 0n}
		>
			{$i18n.admin.treasury_withdraw_cta}
		</Button>
	</form>

	{#if treasuryNotice !== undefined}
		<p
			class="border-success/40 bg-success/10 text-body2 text-default rounded-md border p-2"
			role="status"
		>
			{treasuryNotice}
		</p>
	{/if}
</section>

{#if error !== undefined}
	<p class="border-danger bg-danger/10 text-body2 text-danger rounded-md border p-2" role="alert">
		{error}
	</p>
{/if}

{#if progress}
	<Backdrop spinner />
{/if}
