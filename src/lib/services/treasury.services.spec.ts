import * as escrowApi from '$lib/api/escrow-admin.api';
import { ICP_LEDGER } from '$lib/constants/tokens.constants';
import { treasuryBalance, treasuryWithdraw } from '$lib/services/treasury.services';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { identity } = await vi.hoisted(async () => {
	const { Ed25519KeyIdentity } = await import('@icp-sdk/core/identity');
	return { identity: Ed25519KeyIdentity.generate() as Ed25519KeyIdentity };
});

vi.mock('$lib/api/escrow-admin.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: () => Promise.resolve(identity)
}));

describe('treasury.services', () => {
	const asset = { Icrc: Principal.fromText(ICP_LEDGER.ledgerCanisterId) };
	const owner = Ed25519KeyIdentity.generate().getPrincipal();

	beforeEach(() => vi.clearAllMocks());

	it('should read the balance of the settlement ledger', async () => {
		vi.mocked(escrowApi.adminTreasuryBalance).mockResolvedValue(5n);

		expect(await treasuryBalance()).toBe(5n);
		expect(escrowApi.adminTreasuryBalance).toHaveBeenCalledWith({ identity, asset });
	});

	it('should withdraw the exact amount to the account it was given', async () => {
		vi.mocked(escrowApi.adminTreasuryWithdraw).mockResolvedValue(42n);

		expect(await treasuryWithdraw({ to: { owner }, amount: 3n })).toBe(42n);
		expect(escrowApi.adminTreasuryWithdraw).toHaveBeenCalledWith({
			identity,
			asset,
			amount: 3n,
			to: { owner, subaccount: [] }
		});
	});

	it('should keep the subaccount, which decides who receives the money', async () => {
		const subaccount = new Uint8Array(32).fill(7);

		await treasuryWithdraw({ to: { owner, subaccount }, amount: 3n });

		expect(vi.mocked(escrowApi.adminTreasuryWithdraw).mock.calls[0][0].to.subaccount).toEqual([
			subaccount
		]);
	});
});
