import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ESCROW_CANISTER_ID } from '$lib/constants/canisters.constants';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import {
	consentDeal,
	createAndFundDeal,
	createDeposit,
	creationFee,
	getClaimableDeal,
	inferCreateRole,
	listAllMyDeals,
	preApprovalAmount
} from '$lib/services/deal.services';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import type { Deal, FeeSchedule } from '$lib/types/deal';
import { ESCROW_LIST_PAGE_SIZE } from '$lib/utils/pagination.utils';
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
	describe('listAllMyDeals', () => {
		it('should ask the escrow for full pages from the start', async () => {
			vi.mocked(escrowApi.listMyDeals).mockResolvedValueOnce([]);

			await listAllMyDeals();

			expect(escrowApi.listMyDeals).toHaveBeenCalledWith(
				expect.objectContaining({ offset: 0n, limit: ESCROW_LIST_PAGE_SIZE })
			);
		});

		it('should sign every page with the identity it started with', async () => {
			vi.mocked(safeGetIdentityOnce).mockClear();
			vi.mocked(escrowApi.listMyDeals)
				.mockResolvedValueOnce(
					Array.from({ length: Number(ESCROW_LIST_PAGE_SIZE) }, () => ({}) as EscrowDid.DealView)
				)
				.mockResolvedValueOnce([]);

			await listAllMyDeals();

			const [first, second] = vi.mocked(escrowApi.listMyDeals).mock.calls.slice(-2);
			expect(safeGetIdentityOnce).toHaveBeenCalledOnce();
			expect(second[0].identity).toBe(first[0].identity);
		});
	});

	describe('consentDeal', () => {
		const caller = Ed25519KeyIdentity.generate();
		const other = Ed25519KeyIdentity.generate().getPrincipal();
		const reserve = 2_500_000n;
		const deal = (overrides: Partial<Deal>) =>
			({
				id: 7n,
				amount,
				asset: { Icrc: Principal.fromText(ICP_LEDGER.ledgerCanisterId) },
				expires_at_ns: expiresAtNs,
				fees: { dispute_reserve_per_party: reserve } as Deal['fees'],
				payer: [other],
				recipient: [caller.getPrincipal()],
				payer_consent: { Accepted: null },
				recipient_consent: { Pending: null },
				...overrides
			}) as Partial<Deal> as Deal;

		beforeEach(() => {
			vi.clearAllMocks();
			vi.mocked(safeGetIdentityOnce).mockResolvedValueOnce(caller);
			vi.mocked(ledgerApi.transactionFee).mockResolvedValue(ledgerFee);
		});

		it('should approve only the reserve for the recipient', async () => {
			await consentDeal({ deal: deal({}) });

			expect(ledgerApi.approve).toHaveBeenCalledWith(
				expect.objectContaining({
					ledgerCanisterId: ICP_LEDGER.ledgerCanisterId,
					spender: { owner: ESCROW_CANISTER_ID, subaccount: undefined },
					amount: preApprovalAmount({
						role: 'recipient-consent',
						disputeReservePerParty: reserve,
						ledgerFee
					}),
					expiresAtNs: expiresAtNs
				})
			);
			expect(vi.mocked(ledgerApi.approve).mock.calls[0][0].amount).toBeLessThan(amount);
		});

		it('should approve the amount and the reserve for the payer', async () => {
			await consentDeal({
				deal: deal({
					payer: [caller.getPrincipal()],
					recipient: [other],
					payer_consent: { Pending: null },
					recipient_consent: { Accepted: null }
				})
			});

			expect(vi.mocked(ledgerApi.approve).mock.calls[0][0].amount).toBeGreaterThanOrEqual(
				amount + reserve + ledgerFee
			);
		});

		it('should approve nothing again for a party that already consented', async () => {
			await consentDeal({ deal: deal({ recipient_consent: { Accepted: null } }) });

			expect(ledgerApi.approve).not.toHaveBeenCalled();
			expect(escrowApi.consentDeal).toHaveBeenCalledWith({ identity: caller, dealId: 7n });
		});

		it('should not consent when the approval fails', async () => {
			vi.mocked(ledgerApi.approve).mockRejectedValueOnce(new Error('offline'));

			await expect(consentDeal({ deal: deal({}) })).rejects.toThrow('offline');
			expect(escrowApi.consentDeal).not.toHaveBeenCalled();
		});
	});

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

	describe('createDeposit', () => {
		it('should charge a tip its amount and one transfer fee, with no reserve or creation fee', () => {
			expect(createDeposit({ role: 'tip-create', amount, ledgerFee })).toEqual({
				amount,
				disputeReserve: 0n,
				creationFee: 0n,
				ledgerFees: ledgerFee,
				total: amount + ledgerFee
			});
		});

		it('should charge a paying creator the amount, the refundable reserve and the creation fee', () => {
			expect(createDeposit({ role: 'payer-create', amount, ledgerFee, fees })).toEqual({
				amount,
				disputeReserve: 2_500_000n,
				creationFee: 30_000n,
				ledgerFees: 2n * ledgerFee,
				total: amount + 2_500_000n + 30_000n + 2n * ledgerFee
			});
		});

		it('should charge a receiving creator the reserve and the creation fee, not the amount', () => {
			expect(createDeposit({ role: 'recipient-create', amount, ledgerFee, fees })).toEqual({
				amount: 0n,
				disputeReserve: 2_500_000n,
				creationFee: 30_000n,
				ledgerFees: 2n * ledgerFee,
				total: 2_500_000n + 30_000n + 2n * ledgerFee
			});
		});

		it('should be what the create approval covers, minus the approve rounding unit', () => {
			const call = { role: 'payer-create', amount, ledgerFee, fees } as const;

			expect(preApprovalAmount(call)).toBe(createDeposit(call).total + 1n);
		});
	});

	describe('inferCreateRole', () => {
		const counterparty = Principal.fromText('2vxsx-fae');

		it('should make the creator the payer when the counterparty is the recipient', () => {
			expect(inferCreateRole({ recipient: counterparty })).toBe('payer-create');
		});

		it('should make the creator the recipient when the counterparty is the payer', () => {
			expect(inferCreateRole({ payer: counterparty })).toBe('recipient-create');
		});

		it('should be a tip without a counterparty', () => {
			expect(inferCreateRole({})).toBe('tip-create');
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
				expect.objectContaining({ amount: amount + ledgerFee + 1n, expiresAtNs: expiresAtNs })
			);
			expect(vi.mocked(ledgerApi.approve).mock.invocationCallOrder[0]).toBeLessThan(
				vi.mocked(escrowApi.createDeal).mock.invocationCallOrder[0]
			);
			expect(escrowApi.getFees).not.toHaveBeenCalled();
		});

		it('should leave the expiry policy to the canister default when none is picked', async () => {
			await createAndFundDeal({
				amount,
				expires_at_ns: expiresAtNs,
				token: ICP_LEDGER,
				recipient: Principal.anonymous()
			});

			expect(escrowApi.createDeal).toHaveBeenCalledWith(
				expect.objectContaining({ params: expect.objectContaining({ expiry_policy: [] }) })
			);
		});

		it('should send the expiry policy the creator of a two-party deal picked', async () => {
			await createAndFundDeal({
				amount,
				expires_at_ns: expiresAtNs,
				token: ICP_LEDGER,
				payer: Principal.anonymous(),
				expiryPolicy: 'OpenDispute'
			});

			expect(escrowApi.createDeal).toHaveBeenCalledWith(
				expect.objectContaining({
					params: expect.objectContaining({ expiry_policy: [{ OpenDispute: null }] })
				})
			);
		});

		it('should send no expiry policy on a tip, which the canister would refuse', async () => {
			await createAndFundDeal({
				amount,
				expires_at_ns: expiresAtNs,
				token: ICP_LEDGER,
				expiryPolicy: 'RefundToPayer'
			});

			expect(escrowApi.createDeal).toHaveBeenCalledWith(
				expect.objectContaining({ params: expect.objectContaining({ expiry_policy: [] }) })
			);
		});

		it.each(['payer', 'recipient'] as const)(
			'should let only the escrow spend, and bind the counterparty as the %s',
			async (side) => {
				const counterparty = Ed25519KeyIdentity.generate().getPrincipal();

				await createAndFundDeal({
					amount,
					expires_at_ns: expiresAtNs,
					token: ICP_LEDGER,
					[side]: counterparty
				});

				expect(ledgerApi.approve).toHaveBeenCalledWith(
					expect.objectContaining({
						ledgerCanisterId: ICP_LEDGER.ledgerCanisterId,
						spender: { owner: ESCROW_CANISTER_ID, subaccount: undefined }
					})
				);
				expect(escrowApi.createDeal).toHaveBeenCalledWith(
					expect.objectContaining({
						params: expect.objectContaining({
							amount,
							asset: { Icrc: Principal.fromText(ICP_LEDGER.ledgerCanisterId) },
							expires_at_ns: expiresAtNs,
							payer: [],
							recipient: [],
							[side]: [counterparty]
						})
					})
				);
			}
		);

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

	describe('getClaimableDeal', () => {
		const preview = { id: 7n } as EscrowDid.ClaimableDealView;

		beforeEach(() => {
			vi.clearAllMocks();
			vi.mocked(escrowApi.getClaimableDeal).mockResolvedValue(preview);
		});

		it('should pass the claim code from the share link', async () => {
			await expect(getClaimableDeal({ dealId: 7n, claimCode: 'abc' })).resolves.toBe(preview);

			expect(escrowApi.getClaimableDeal).toHaveBeenCalledWith(
				expect.objectContaining({ dealId: 7n, claimCode: 'abc' })
			);
		});

		it('should read the preview without a claim code', async () => {
			await getClaimableDeal({ dealId: 7n });

			expect(escrowApi.getClaimableDeal).toHaveBeenCalledWith(
				expect.objectContaining({ dealId: 7n, claimCode: undefined })
			);
		});
	});
});
