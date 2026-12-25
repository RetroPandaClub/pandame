import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow-dispute.api';
import {
	castVote,
	finalizeDispute,
	listAllMyDisputes,
	openDispute,
	submitEvidence,
	withdrawDispute
} from '$lib/services/dispute.services';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import { disputesStore } from '$lib/stores/disputes.store';
import { VOTE_CC } from '$lib/utils/dispute.utils';
import { ESCROW_LIST_PAGE_SIZE } from '$lib/utils/pagination.utils';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { get } from 'svelte/store';
import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow-dispute.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

describe('dispute.services', () => {
	describe('listAllMyDisputes', () => {
		it('should ask the escrow for full pages from the start', async () => {
			vi.mocked(escrowApi.listMyDisputes).mockResolvedValueOnce([]);

			await listAllMyDisputes();

			expect(escrowApi.listMyDisputes).toHaveBeenCalledWith(
				expect.objectContaining({ offset: 0n, limit: ESCROW_LIST_PAGE_SIZE })
			);
		});

		it('should sign every page with the identity it started with', async () => {
			vi.mocked(safeGetIdentityOnce).mockClear();
			vi.mocked(escrowApi.listMyDisputes)
				.mockResolvedValueOnce(
					Array.from({ length: Number(ESCROW_LIST_PAGE_SIZE) }, () => ({}) as EscrowDid.DisputeView)
				)
				.mockResolvedValueOnce([]);

			await listAllMyDisputes();

			const [first, second] = vi.mocked(escrowApi.listMyDisputes).mock.calls.slice(-2);
			expect(safeGetIdentityOnce).toHaveBeenCalledOnce();
			expect(second[0].identity).toBe(first[0].identity);
		});
	});

	// Every action ends the same way: the new dispute in the store, then a reload for the rest.
	it.each([
		{ name: 'openDispute', act: () => openDispute({ dealId: 7n }), call: escrowApi.openDispute },
		{
			name: 'submitEvidence',
			act: () => submitEvidence({ disputeId: 1n, note: 'photo' }),
			call: escrowApi.submitEvidence
		},
		{
			name: 'castVote',
			act: () => castVote({ disputeId: 1n, vote: VOTE_CC }),
			call: escrowApi.castVote
		},
		{
			name: 'finalizeDispute',
			act: () => finalizeDispute({ disputeId: 1n }),
			call: escrowApi.finalizeDispute
		},
		{
			name: 'withdrawDispute',
			act: () => withdrawDispute({ disputeId: 1n, proposal: VOTE_CC }),
			call: escrowApi.withdrawDispute
		}
	])('$name should store what the canister answers', async ({ act, call }) => {
		const dispute = (fee: bigint) =>
			({ id: 1n, arbitration_fee: fee }) as Partial<EscrowDid.DisputeView> as EscrowDid.DisputeView;
		const onReload = vi.fn();
		window.addEventListener('pandameReloadDeals', onReload, { once: true });
		disputesStore.set([dispute(1n)]);
		vi.mocked(call).mockResolvedValueOnce(dispute(2n));

		await act();

		expect(get(disputesStore)).toEqual([dispute(2n)]);
		expect(onReload).toHaveBeenCalledOnce();
	});
});
