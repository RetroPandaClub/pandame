import { DealStatuses } from '$lib/enums/deal-status';
import {
	TRANSACTIONS_TABS,
	TransactionsTabs,
	type TransactionsTabName
} from '$lib/enums/transactions-tab';
import type { Deal } from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import { dealStatus, sideOf } from '$lib/utils/deal.utils';
import type { Principal } from '@icp-sdk/core/principal';

export const isTransactionsTab = (value: string | null): value is TransactionsTabName =>
	value !== null && (TRANSACTIONS_TABS as readonly string[]).includes(value);

// Pending is the consent gate (`Created`), Active the signature gate (`Funded`).
// Terminal statuses live on History; disputes come from `disputesStore`, not from deals.
const inTab = (deal: Deal, tab: TransactionsTabName, principal: Principal | undefined): boolean => {
	if (sideOf(deal, principal) === 'unknown') {
		return false;
	}
	const status = dealStatus(deal);
	switch (tab) {
		case TransactionsTabs.Pending:
			return status === DealStatuses.Created;
		case TransactionsTabs.Active:
			return status === DealStatuses.Funded;
		case TransactionsTabs.Disputed:
			return false;
	}
};

const compareNs = (a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0);

// Waiting for consent, the newest first. Active, the closest to its expiry
// first, so the user acts before the expiry policy decides the deal.
const ORDER: Record<TransactionsTabName, (a: Deal, b: Deal) => number> = {
	[TransactionsTabs.Pending]: (a, b) => compareNs(b.created_at_ns, a.created_at_ns),
	[TransactionsTabs.Active]: (a, b) => compareNs(a.expires_at_ns, b.expires_at_ns),
	[TransactionsTabs.Disputed]: () => 0
};

export const dealsInTransactionsTab = ({
	deals,
	tab,
	principal
}: {
	deals: Deal[] | undefined;
	tab: TransactionsTabName;
	principal: Principal | undefined;
}): Deal[] => (deals ?? []).filter((deal) => inTab(deal, tab, principal)).sort(ORDER[tab]);

export const disputesInTransactionsTab = (disputes: Dispute[] | undefined): Dispute[] =>
	disputes ?? [];

export const transactionsTabCounts = ({
	deals,
	disputes,
	principal
}: {
	deals: Deal[] | undefined;
	disputes: Dispute[] | undefined;
	principal: Principal | undefined;
}): Record<TransactionsTabName, number> => ({
	[TransactionsTabs.Pending]: dealsInTransactionsTab({
		deals,
		tab: TransactionsTabs.Pending,
		principal
	}).length,
	[TransactionsTabs.Active]: dealsInTransactionsTab({
		deals,
		tab: TransactionsTabs.Active,
		principal
	}).length,
	[TransactionsTabs.Disputed]: disputesInTransactionsTab(disputes).length
});
