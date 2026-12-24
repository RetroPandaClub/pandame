import * as escrowApi from '$lib/api/escrow.api';
import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ESCROW_CANISTER_ID } from '$lib/constants/canisters.constants';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import { consentDeal, preApprovalAmount } from '$lib/services/deal.services';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import type { Deal } from '$lib/types/deal';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/api/icrc-ledger.api');
vi.mock('$lib/stores/deals.store', () => ({ dealsStore: { upsert: vi.fn() } }));
vi.mock('$lib/services/identity.services', () => ({ safeGetIdentityOnce: vi.fn() }));

const ledgerFee = 10_000n;
const amount = 100_000_000n;
const expiresAtNs = 1_000_000n;

describe('deal.services consentDeal', () => {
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
