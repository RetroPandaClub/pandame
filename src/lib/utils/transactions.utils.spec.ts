import { TransactionsTabs, type TransactionsTabName } from '$lib/enums/transactions-tab';
import type { Deal } from '$lib/types/deal';
import type { Dispute } from '$lib/types/dispute';
import {
	dealsInTransactionsTab,
	disputesInTransactionsTab,
	isTransactionsTab,
	transactionsTabCounts
} from '$lib/utils/transactions.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

const ME = Principal.fromText('aaaaa-aa');
const OTHER = Principal.fromText('2vxsx-fae');
const STRANGER = Principal.fromText('ryjl3-tyaaa-aaaaa-aaaba-cai');

// Only the fields the tab rule reads.
const deal = ({
	id,
	status,
	payer = ME,
	recipient = OTHER
}: {
	id: bigint;
	status: Deal['status'];
	payer?: Principal;
	recipient?: Principal;
}): Deal => ({ id, status, payer: [payer], recipient: [recipient] }) as Deal;

const CREATED_AS_PAYER = deal({ id: 1n, status: { Created: null } });
const CREATED_AS_RECIPIENT = deal({
	id: 2n,
	status: { Created: null },
	payer: OTHER,
	recipient: ME
});
const FUNDED = deal({ id: 3n, status: { Funded: null } });
const SETTLED = deal({ id: 4n, status: { Settled: null } });
const NOT_MINE = deal({ id: 5n, status: { Created: null }, payer: OTHER, recipient: STRANGER });

const DEALS = [CREATED_AS_PAYER, CREATED_AS_RECIPIENT, FUNDED, SETTLED, NOT_MINE];

const DISPUTES = [{ id: 1n } as Dispute, { id: 2n } as Dispute];

describe('transactions.utils', () => {
	describe('isTransactionsTab', () => {
		it('accepts the three tabs', () => {
			expect(isTransactionsTab('pending')).toBe(true);
			expect(isTransactionsTab('active')).toBe(true);
			expect(isTransactionsTab('disputed')).toBe(true);
		});

		it('rejects anything else', () => {
			expect(isTransactionsTab(null)).toBe(false);
			expect(isTransactionsTab('created')).toBe(false);
		});
	});

	describe('dealsInTransactionsTab', () => {
		it('puts my Created deals in Pending, on either side', () => {
			expect(
				dealsInTransactionsTab({ deals: DEALS, tab: TransactionsTabs.Pending, principal: ME })
			).toEqual([CREATED_AS_PAYER, CREATED_AS_RECIPIENT]);
		});

		it('puts my Funded deals in Active', () => {
			expect(
				dealsInTransactionsTab({ deals: DEALS, tab: TransactionsTabs.Active, principal: ME })
			).toEqual([FUNDED]);
		});

		it('puts the newest first in Pending, and the closest to expiry first in Active', () => {
			const at = (id: bigint, status: Deal['status'], times: Partial<Deal>) => ({
				...deal({ id, status }),
				...times
			});
			const ids = (tab: TransactionsTabName, deals: Deal[]) =>
				dealsInTransactionsTab({ deals, tab, principal: ME }).map(({ id }) => id);

			expect(
				ids(TransactionsTabs.Pending, [
					at(1n, { Created: null }, { created_at_ns: 1n }),
					at(2n, { Created: null }, { created_at_ns: 2n })
				])
			).toEqual([2n, 1n]);
			expect(
				ids(TransactionsTabs.Active, [
					at(3n, { Funded: null }, { expires_at_ns: 9n }),
					at(4n, { Funded: null }, { expires_at_ns: 5n })
				])
			).toEqual([4n, 3n]);
		});

		it('never lists deals in Disputed', () => {
			expect(
				dealsInTransactionsTab({ deals: DEALS, tab: TransactionsTabs.Disputed, principal: ME })
			).toEqual([]);
		});

		it('lists nothing without a principal or before deals load', () => {
			expect(
				dealsInTransactionsTab({
					deals: DEALS,
					tab: TransactionsTabs.Pending,
					principal: undefined
				})
			).toEqual([]);
			expect(
				dealsInTransactionsTab({ deals: undefined, tab: TransactionsTabs.Pending, principal: ME })
			).toEqual([]);
		});
	});

	describe('disputesInTransactionsTab', () => {
		it('lists every loaded dispute', () => {
			expect(disputesInTransactionsTab(DISPUTES)).toEqual(DISPUTES);
		});

		it('lists nothing before disputes load', () => {
			expect(disputesInTransactionsTab(undefined)).toEqual([]);
		});
	});

	describe('transactionsTabCounts', () => {
		it('counts what each tab lists', () => {
			expect(transactionsTabCounts({ deals: DEALS, disputes: DISPUTES, principal: ME })).toEqual({
				pending: 2,
				active: 1,
				disputed: 2
			});
		});

		it('counts zero before anything loads', () => {
			expect(
				transactionsTabCounts({ deals: undefined, disputes: undefined, principal: ME })
			).toEqual({ pending: 0, active: 0, disputed: 0 });
		});
	});
});
