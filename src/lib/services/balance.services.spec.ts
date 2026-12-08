import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ICP_TOKEN } from '$lib/constants/tokens.constants';
import { ledgerFee } from '$lib/services/balance.services';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/icrc-ledger.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate())),
	getIdentityOrAnonymous: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

describe('balance.services', () => {
	describe('ledgerFee', () => {
		beforeEach(() => {
			vi.clearAllMocks();
		});

		it('should read the transfer fee from the token ledger', async () => {
			vi.mocked(ledgerApi.transactionFee).mockResolvedValue(2_000_000_000_000n);

			await expect(ledgerFee({ token: ICP_TOKEN })).resolves.toBe(2_000_000_000_000n);
			expect(ledgerApi.transactionFee).toHaveBeenCalledWith(
				expect.objectContaining({ ledgerCanisterId: ICP_TOKEN.ledgerCanisterId })
			);
		});
	});
});
