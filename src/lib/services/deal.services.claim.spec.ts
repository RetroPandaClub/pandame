import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { acceptDeal } from '$lib/services/deal.services';
import { dealsStore } from '$lib/stores/deals.store';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import type { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { claimant } = await vi.hoisted(async () => {
	const { Ed25519KeyIdentity } = await import('@icp-sdk/core/identity');
	return { claimant: Ed25519KeyIdentity.generate() };
});

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/stores/deals.store', () => ({ dealsStore: { upsert: vi.fn() } }));
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: () => Promise.resolve(claimant)
}));

describe('deal.services: claim of a tip', () => {
	const settledFor = (recipient: Principal) =>
		({
			id: 7n,
			payer: [],
			recipient: [recipient],
			status: { Settled: null }
		}) as Partial<EscrowDid.DealView> as EscrowDid.DealView;

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('should give the deal to its recipient', async () => {
		const deal = settledFor(claimant.getPrincipal());
		vi.mocked(escrowApi.acceptDeal).mockResolvedValueOnce(deal);

		await expect(acceptDeal({ dealId: 7n, claimCode: 'abc' })).resolves.toBe(deal);
		expect(dealsStore.upsert).toHaveBeenCalledWith(deal);
	});

	it('should tell anyone else that the tip was already claimed', async () => {
		vi.mocked(escrowApi.acceptDeal).mockResolvedValueOnce(
			settledFor(Ed25519KeyIdentity.generate().getPrincipal())
		);

		await expect(acceptDeal({ dealId: 7n, claimCode: 'abc' })).rejects.toMatchObject({
			name: 'TipAlreadyClaimedError'
		});
		expect(dealsStore.upsert).not.toHaveBeenCalled();
	});
});
