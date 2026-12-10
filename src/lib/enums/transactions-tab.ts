// The three tabs of the Transactions page, in display order.
export const TransactionsTabs = {
	Pending: 'pending',
	Active: 'active',
	Disputed: 'disputed'
} as const;

export type TransactionsTabName = (typeof TransactionsTabs)[keyof typeof TransactionsTabs];

export const TRANSACTIONS_TABS: readonly TransactionsTabName[] = [
	TransactionsTabs.Pending,
	TransactionsTabs.Active,
	TransactionsTabs.Disputed
];
