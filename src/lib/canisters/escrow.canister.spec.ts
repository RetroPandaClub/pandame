import type { EscrowDid, EscrowService } from '$declarations';
import type { EscrowCanisterError } from '$lib/canisters/escrow-services.canister';
import { EscrowCanister } from '$lib/canisters/escrow.canister';
import type { ActorSubclass } from '@icp-sdk/core/agent';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const preview = { id: 7n } as EscrowDid.ClaimableDealView;

const getClaimableDealMock =
	vi.fn<(dealId: bigint, claimCode: [] | [string]) => Promise<EscrowDid.GetClaimableDealResult>>();

const service: Partial<EscrowService> = {
	get_claimable_deal: Object.assign(getClaimableDealMock, {
		withOptions: () => getClaimableDealMock
	})
};

const escrowCanister = (): EscrowCanister =>
	EscrowCanister.create({
		canisterId: Principal.fromText('aaaaa-aa'),
		serviceOverride: service as ActorSubclass<EscrowService>,
		certifiedServiceOverride: service as ActorSubclass<EscrowService>
	});

describe('escrow.canister', () => {
	describe('getClaimableDeal', () => {
		beforeEach(() => {
			vi.clearAllMocks();
			getClaimableDealMock.mockResolvedValue({ Ok: preview });
		});

		it('should pass the claim code as an opt', async () => {
			await expect(
				escrowCanister().getClaimableDeal({ dealId: 7n, claimCode: 'abc' })
			).resolves.toBe(preview);

			expect(getClaimableDealMock).toHaveBeenCalledWith(7n, ['abc']);
		});

		it('should send no claim code when there is none', async () => {
			await escrowCanister().getClaimableDeal({ dealId: 7n });

			expect(getClaimableDealMock).toHaveBeenCalledWith(7n, []);
		});

		it('should throw the canister error with its variant', async () => {
			getClaimableDealMock.mockResolvedValue({ Err: { MissingClaimCode: null } });

			await expect(escrowCanister().getClaimableDeal({ dealId: 7n })).rejects.toMatchObject({
				name: 'EscrowCanisterError',
				variant: { MissingClaimCode: null }
			} satisfies Partial<EscrowCanisterError>);
		});
	});
});
