// The filters of the history, in the order the chip goes through them.
export const DEAL_FILTERS = [
	'all',
	'active',
	'settled',
	'refunded',
	'disputed',
	'cancelled'
] as const;

export type DealFilter = (typeof DEAL_FILTERS)[number];
