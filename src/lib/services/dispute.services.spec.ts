import * as escrowApi from '$lib/api/escrow.api';
import { listAllMyDisputes } from '$lib/services/dispute.services';
import { ESCROW_LIST_PAGE_SIZE } from '$lib/utils/pagination.utils';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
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
	});
});
