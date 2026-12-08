import * as ledgerApi from '$lib/api/icrc-ledger.api';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import { ledgerFee, loadToken } from '$lib/services/balance.services';
import { tokensStore } from '$lib/stores/tokens.store';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { get } from 'svelte/store';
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

			await expect(ledgerFee({ token: ICP_LEDGER })).resolves.toBe(2_000_000_000_000n);
			expect(ledgerApi.transactionFee).toHaveBeenCalledWith(
				expect.objectContaining({ ledgerCanisterId: ICP_LEDGER.ledgerCanisterId })
			);
		});
	});

	describe('loadToken', () => {
		beforeEach(() => {
			vi.clearAllMocks();
		});

		it('should store the symbol, name and decimals the ledger reports', async () => {
			vi.mocked(ledgerApi.metadata).mockResolvedValue([
				['icrc1:symbol', { Text: 'ckETH' }],
				['icrc1:name', { Text: 'ckETH' }],
				['icrc1:decimals', { Nat: 18n }],
				['icrc1:fee', { Nat: 2_000_000_000_000n }]
			]);

			await loadToken({ token: ICP_LEDGER });

			expect(get(tokensStore)[ICP_LEDGER.ledgerCanisterId]).toEqual({
				ledgerCanisterId: ICP_LEDGER.ledgerCanisterId,
				symbol: 'ckETH',
				name: 'ckETH',
				decimals: 18
			});
		});

		it('should refuse incomplete metadata', async () => {
			vi.mocked(ledgerApi.metadata).mockResolvedValue([['icrc1:symbol', { Text: 'X' }]]);

			await expect(loadToken({ token: ICP_LEDGER })).rejects.toThrow('incomplete metadata');
		});
	});
});
