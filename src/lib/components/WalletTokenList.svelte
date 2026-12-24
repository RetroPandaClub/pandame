<script lang="ts">
	import Money from '$lib/components/Money.svelte';
	import { SUPPORTED_LEDGERS } from '$lib/constants/tokens.constants';
	import { userSignedIn } from '$lib/derived/user.derived';
	import { myBalance } from '$lib/services/balance.services';
	import { i18n } from '$lib/stores/i18n.store';
	import { tokenFailedStore } from '$lib/stores/token-failed.store';
	import { tokensStore } from '$lib/stores/tokens.store';
	import type { TokenLedger } from '$lib/types/token';

	interface Props {
		/** Ledgers to surface. Defaults to {@link SUPPORTED_LEDGERS} (one today). */
		tokens?: readonly TokenLedger[];
	}

	let { tokens = SUPPORTED_LEDGERS }: Props = $props();

	type RowState =
		{ status: 'loading' } | { status: 'ready'; balance: bigint } | { status: 'error' };

	// Keyed by ledger canister id so it stays stable when the list reorders.
	let states = $state<Record<string, RowState>>({});

	$effect(() => {
		const list = tokens;
		const signedIn = $userSignedIn;

		if (!signedIn) {
			states = {};
			return;
		}

		// Late-arriving balances must not clobber a later effect run.
		let cancelled = false;

		const next: Record<string, RowState> = {};
		for (const token of list) {
			next[token.ledgerCanisterId] = { status: 'loading' };
		}
		states = next;

		for (const token of list) {
			(async () => {
				try {
					const balance = await myBalance({ token });
					if (cancelled) {
						return;
					}
					states = {
						...states,
						[token.ledgerCanisterId]: { status: 'ready', balance }
					};
				} catch (err) {
					if (cancelled) {
						return;
					}
					console.error(`Failed to load the balance on ${token.ledgerCanisterId}:`, err);
					states = {
						...states,
						[token.ledgerCanisterId]: { status: 'error' }
					};
				}
			})();
		}

		return () => {
			cancelled = true;
		};
	});
</script>

<ul class="flex flex-col">
	{#each tokens as token (token.ledgerCanisterId)}
		{@const state = states[token.ledgerCanisterId]}
		{@const described = $tokensStore[token.ledgerCanisterId]}
		<li
			class="flex items-center justify-between border-b border-[var(--color-border-soft)] py-[14px]"
		>
			<span class="text-default font-sans text-[18px] font-normal">{described?.name ?? ''}</span>
			{#if state === undefined || state.status === 'loading'}
				<span class="text-muted text-body2" aria-live="polite">{$i18n.wallet.loading}</span>
			{:else if state.status === 'error' || (described === undefined && $tokenFailedStore)}
				<span class="text-danger text-body2">{$i18n.wallet.error}</span>
			{:else if described === undefined}
				<!-- Until its ledger has described it, a balance has no decimals or
				     symbol to show it with. -->
				<span class="text-muted text-body2" aria-live="polite">{$i18n.wallet.loading}</span>
			{:else}
				<Money amount={state.balance} token={described} size="md" />
			{/if}
		</li>
	{/each}
</ul>
