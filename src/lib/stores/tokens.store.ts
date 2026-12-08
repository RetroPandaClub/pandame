import type { CanisterIdText } from '$lib/types/canister';
import type { Token } from '$lib/types/token';
import { writable, type Readable } from 'svelte/store';

interface TokensStore extends Readable<Partial<Record<CanisterIdText, Token>>> {
	upsert: (token: Token) => void;
}

const initTokens = (): TokensStore => {
	const { subscribe, update } = writable<Partial<Record<CanisterIdText, Token>>>({});

	return {
		subscribe,
		upsert: (token) => update((current) => ({ ...current, [token.ledgerCanisterId]: token }))
	};
};

/** Tokens as their ledgers describe them, keyed by ledger canister id. */
export const tokensStore = initTokens();
