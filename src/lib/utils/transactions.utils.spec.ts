import { TransactionsTabs } from '$lib/enums/transactions-tab';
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

const dispute = (id: bigint, phase: Dispute['phase']) =>
	({ id, phase }) as Partial<Dispute> as Dispute;

const DISPUTES = [dispute(1n, { Evidence: null }), dispute(2n, { Voting: null })];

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
		it('lists the open disputes, not the resolved ones', () => {
			const resolved = dispute(3n, { Resolved: null });

			expect(disputesInTransactionsTab([...DISPUTES, resolved])).toEqual(DISPUTES);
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
