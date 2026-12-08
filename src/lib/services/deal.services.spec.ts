import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import { createAndFundDeal, creationFee, preApprovalAmount } from '$lib/services/deal.services';
import type { FeeSchedule } from '$lib/types/deal';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/api/icrc-ledger.api');
vi.mock('$lib/stores/deals.store', () => ({ dealsStore: { upsert: vi.fn() } }));
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate())),
	getIdentityOrAnonymous: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

const ledgerFee = 10_000n;
const amount = 100_000_000n;
const expiresAtNs = 1_000_000n;

const fees: FeeSchedule = {
	escrow_fee_multiplier: 2,
	creation_fee_multiplier: 3,
	arbitration_min_fee: 0n,
	arbitration_fee_bps: 500,
	withdraw_fee_pct: 25
};

describe('deal.services', () => {
	describe('preApprovalAmount', () => {
		it('should cover a tip amount and the transfer_from fee', () => {
			expect(preApprovalAmount({ role: 'tip-create', amount, ledgerFee })).toBe(
				amount + ledgerFee + 1n
			);
		});

		it('should take the payer reserve and creation fee from the fee schedule', () => {
			// 5% of the amount is the arbitration fee; each party reserves half.
			expect(preApprovalAmount({ role: 'payer-create', amount, ledgerFee, fees })).toBe(
				amount + 2_500_000n + 30_000n + 2n * ledgerFee + 1n
			);
		});

		it('should use the minimum arbitration fee, halved and rounded up, when it is larger', () => {
			expect(
				preApprovalAmount({
					role: 'recipient-create',
					amount: 1_000n,
					ledgerFee,
					fees: { ...fees, arbitration_min_fee: 30_001n }
				})
			).toBe(15_001n + 30_000n + 2n * ledgerFee + 1n);
		});
	});

	describe('creationFee', () => {
		it('should scale the ledger fee, so each token is quoted in its own units', () => {
			expect(creationFee({ fees, ledgerFee })).toBe(30_000n);
			// A ckETH-like ledger: the same schedule, a much larger base fee.
			expect(creationFee({ fees, ledgerFee: 2_000_000_000_000n })).toBe(6_000_000_000_000n);
		});
	});

	describe('createAndFundDeal', () => {
		beforeEach(() => {
			vi.clearAllMocks();
			vi.mocked(ledgerApi.transactionFee).mockResolvedValue(ledgerFee);
			vi.mocked(escrowApi.getFees).mockResolvedValue(fees);
			vi.mocked(escrowApi.createDeal).mockResolvedValue({} as EscrowDid.DealView);
		});

		it('should approve the tip deposit before creating the tip', async () => {
			await createAndFundDeal({ amount, expires_at_ns: expiresAtNs, token: ICP_LEDGER });

			expect(ledgerApi.approve).toHaveBeenCalledWith(
				expect.objectContaining({ amount: amount + ledgerFee + 1n, expiresAt: expiresAtNs })
			);
			expect(vi.mocked(ledgerApi.approve).mock.invocationCallOrder[0]).toBeLessThan(
				vi.mocked(escrowApi.createDeal).mock.invocationCallOrder[0]
			);
			expect(escrowApi.getFees).not.toHaveBeenCalled();
		});

		it('should approve a two-party deal from the live fee schedule', async () => {
			await createAndFundDeal({
				amount,
				expires_at_ns: expiresAtNs,
				token: ICP_LEDGER,
				recipient: Principal.anonymous()
			});

			expect(escrowApi.getFees).toHaveBeenCalledTimes(1);
			expect(ledgerApi.approve).toHaveBeenCalledWith(
				expect.objectContaining({
					amount: preApprovalAmount({ role: 'payer-create', amount, ledgerFee, fees })
				})
			);
		});
	});
});
