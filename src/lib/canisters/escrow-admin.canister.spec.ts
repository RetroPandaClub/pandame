import type { EscrowDid, EscrowService } from '$declarations';
import { EscrowAdminCanister } from '$lib/canisters/escrow-admin.canister';
import type { ActorSubclass } from '@icp-sdk/core/agent';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const adminTreasuryWithdrawMock =
	vi.fn<
		(args: EscrowDid.AdminTreasuryWithdrawArgs) => Promise<EscrowDid.AdminTreasuryBalanceResult>
	>();

const service: Partial<EscrowService> = {
	admin_treasury_withdraw: Object.assign(adminTreasuryWithdrawMock, {
		withOptions: () => adminTreasuryWithdrawMock
	})
};

const escrowCanister = (): EscrowAdminCanister =>
	EscrowAdminCanister.create({
		canisterId: Principal.fromText('aaaaa-aa'),
		serviceOverride: service as ActorSubclass<EscrowService>,
		certifiedServiceOverride: service as ActorSubclass<EscrowService>
	});

describe('escrow-admin.canister', () => {
	describe('adminTreasuryWithdraw', () => {
		const asset: EscrowDid.Asset = { Icrc: Principal.fromText('aaaaa-aa') };
		const to: EscrowDid.Account = { owner: Principal.fromText('aaaaa-aa'), subaccount: [] };

		beforeEach(() => {
			vi.clearAllMocks();
			adminTreasuryWithdrawMock.mockResolvedValue({ Ok: 42n });
		});

		it('should let the canister stamp the transfer time', async () => {
			await expect(escrowCanister().adminTreasuryWithdraw({ asset, amount: 5n, to })).resolves.toBe(
				42n
			);

			expect(adminTreasuryWithdrawMock).toHaveBeenCalledWith({
				asset,
				amount: 5n,
				to,
				created_at_time_ns: []
			});
		});
	});
});
