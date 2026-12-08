import { SETTLEMENT_LEDGER } from '$lib/constants/tokens.constants';
import { tokensStore } from '$lib/stores/tokens.store';
import type { Token } from '$lib/types/token';
import { derived, type Readable } from 'svelte/store';

/** The settlement token, `undefined` until its ledger has answered. */
export const settlementToken: Readable<Token | undefined> = derived(
	tokensStore,
	($tokens) => $tokens[SETTLEMENT_LEDGER.ledgerCanisterId]
);
