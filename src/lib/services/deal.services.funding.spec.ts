import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import { consentDeal } from '$lib/services/deal.services';
import type { Deal } from '$lib/types/deal';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { identity } = await vi.hoisted(async () => {
	const { Ed25519KeyIdentity } = await import('@icp-sdk/core/identity');
	return { identity: Ed25519KeyIdentity.generate() };
});

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/api/icrc-ledger.api');
vi.mock('$lib/stores/deals.store', () => ({ dealsStore: { upsert: vi.fn() } }));
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: () => Promise.resolve(identity)
}));

describe('deal.services: one funding at a time', () => {
	const steps: string[] = [];

	const deal = (id: bigint): Deal =>
		({
			id,
			amount: 100n,
			asset: { Icrc: Principal.fromText(ICP_LEDGER.ledgerCanisterId) },
			expires_at_ns: 1n,
			fees: { dispute_reserve_per_party: id },
			payer: [Principal.anonymous()],
			recipient: [identity.getPrincipal()],
			payer_consent: { Accepted: null },
			recipient_consent: { Pending: null }
		}) as Partial<Deal> as Deal;

	beforeEach(() => {
		steps.length = 0;
		vi.clearAllMocks();
		vi.mocked(ledgerApi.transactionFee).mockResolvedValue(10n);
		vi.mocked(ledgerApi.approve).mockImplementation(({ amount }) => {
			steps.push(`approve ${amount - 11n}`);
			return Promise.resolve(0n);
		});
		vi.mocked(escrowApi.consentDeal).mockImplementation(({ dealId }) => {
			steps.push(`pull ${dealId}`);
			return Promise.resolve({} as EscrowDid.DealView);
		});
	});

	it('should let the escrow pull for a deal before it approves the next', async () => {
		await Promise.all([consentDeal({ deal: deal(1n) }), consentDeal({ deal: deal(2n) })]);

		expect(steps).toEqual(['approve 1', 'pull 1', 'approve 2', 'pull 2']);
	});

	it('should go on after one that failed', async () => {
		vi.mocked(ledgerApi.approve).mockRejectedValueOnce(new Error('offline'));

		const first = consentDeal({ deal: deal(1n) });
		const second = consentDeal({ deal: deal(2n) });

		await expect(first).rejects.toThrow('offline');
		await second;
		expect(steps).toEqual(['approve 2', 'pull 2']);
	});
});
