import { DealStatuses } from '$lib/enums/deal-status';
import { DisputePhases } from '$lib/enums/dispute';
import {
	TRANSACTIONS_TABS,
	TransactionsTabs,
	type TransactionsTabName
} from '$lib/enums/transactions-tab';
import type { Deal } from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import { dealStatus, sideOf } from '$lib/utils/deal.utils';
import { disputePhase } from '$lib/utils/dispute.utils';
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

export const dealsInTransactionsTab = ({
	deals,
	tab,
	principal
}: {
	deals: Deal[] | undefined;
	tab: TransactionsTabName;
	principal: Principal | undefined;
}): Deal[] => (deals ?? []).filter((deal) => inTab(deal, tab, principal));

// The canister lists the resolved ones too; those deals are on History.
export const disputesInTransactionsTab = (disputes: Dispute[] | undefined): Dispute[] =>
	(disputes ?? []).filter((dispute) => disputePhase(dispute) !== DisputePhases.Resolved);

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
