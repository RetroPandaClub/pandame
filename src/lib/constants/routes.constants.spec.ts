import {
	CLAIM_ROUTE,
	DEAL_ROUTE,
	DISPUTE_ROUTE,
	SHARE_URL,
	TRANSACTIONS_TAB_ROUTE
} from '$lib/constants/routes.constants';
import { TransactionsTabs } from '$lib/enums/transactions-tab';
import { describe, expect, it } from 'vitest';

describe('routes.constants', () => {
	it('should build the paths of a deal', () => {
		expect(DEAL_ROUTE(7n)).toBe('/deals/7');
		expect(DISPUTE_ROUTE(7n)).toBe('/deals/7/dispute');
	});

	it('should open the transactions on a tab', () => {
		expect(TRANSACTIONS_TAB_ROUTE(TransactionsTabs.Active)).toBe('/transactions?tab=active');
	});

	it('should escape the claim code and share an absolute link', () => {
		expect(CLAIM_ROUTE(7n, 'a b&c')).toBe('/claim/7?code=a%20b%26c');
		expect(SHARE_URL(7n, 'abc')).toBe(`${window.location.origin}/claim/7?code=abc`);
	});
});
