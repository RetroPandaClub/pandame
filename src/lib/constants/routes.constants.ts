import { DealModes, type DealMode } from '$lib/enums/deal-mode';
import type { TransactionsTabName } from '$lib/enums/transactions-tab';

export const HISTORY_ROUTE = '/history';
export const TRANSACTIONS_ROUTE = '/transactions';
export const TRANSACTIONS_TAB_ROUTE = (tab: TransactionsTabName): string =>
	`${TRANSACTIONS_ROUTE}?tab=${tab}`;

export const PROFILE_ROUTE = '/profile';
export const PROFILE_EDIT_ROUTE = `${PROFILE_ROUTE}/edit`;
export const PROFILE_WALLET_ROUTE = `${PROFILE_ROUTE}/wallet`;
export const PROFILE_ARBITRATOR_ROUTE = `${PROFILE_ROUTE}/arbitrator`;
export const PROFILE_ADMIN_ROUTE = `${PROFILE_ROUTE}/admin`;

export const NEW_DEAL_ROUTE = '/deals/new';
export const DEAL_ROUTE = (deal_id: bigint): string => `/deals/${deal_id}`;
export const DISPUTE_ROUTE = (deal_id: bigint): string => `${DEAL_ROUTE(deal_id)}/dispute`;

/**
 * Public claim path for the share-link / QR flow.
 * Resolves to `/claim/{deal_id}?code={claim_code}`.
 */
export const CLAIM_ROUTE = (deal_id: bigint, claim_code: string): string =>
	`/claim/${deal_id}?code=${encodeURIComponent(claim_code)}`;

/**
 * Absolute URL for sharing. Uses `window.location.origin` so links work
 * across staging / production satellite hosts without hard-coded domains.
 */
export const SHARE_URL = (deal_id: bigint, claim_code: string): string => {
	if (typeof window === 'undefined') {
		return CLAIM_ROUTE(deal_id, claim_code);
	}

	return `${window.location.origin}${CLAIM_ROUTE(deal_id, claim_code)}`;
};

/** The page of a new deal, opened on one side. `dealModeOf` reads it back. */
export const NEW_DEAL_MODE_ROUTE = (mode: DealMode): string => `${NEW_DEAL_ROUTE}?side=${mode}`;

/** To pay is the default: a link without a side, or with an unknown one, opens on it. */
export const dealModeOf = (url: URL): DealMode =>
	url.searchParams.get('side') === DealModes.Receive ? DealModes.Receive : DealModes.Pay;
