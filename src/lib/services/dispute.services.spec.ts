import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow-dispute.api';
import { listAllMyDisputes } from '$lib/services/dispute.services';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import { ESCROW_LIST_PAGE_SIZE } from '$lib/utils/pagination.utils';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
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
});
