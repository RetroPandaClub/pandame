import type { EscrowDid } from '$declarations';
import { getAgent } from '$lib/actors/agents.ic';
import { EscrowAdminCanister } from '$lib/canisters/escrow-admin.canister';
import { ESCROW_CANISTER_ID } from '$lib/constants/canisters.constants';
import type { QueryParams } from '@dfinity/utils';
import type { Identity } from '@icp-sdk/core/agent';
import type { Principal } from '@icp-sdk/core/principal';

export const getArbitrator = async ({
	identity,
	principal,
	...queryParams
}: {
	identity: Identity;
	principal: Principal;
} & QueryParams): Promise<EscrowDid.ArbitratorProfile | undefined> => {
	const { getArbitrator } = await escrowAdminCanister({ identity });

	return await getArbitrator({ principal, ...queryParams });
};

export const listArbitrators = async ({
	identity,
	offset,
	limit,
	status,
	minScore,
	...queryParams
}: {
	identity: Identity;
	offset?: bigint;
	limit?: bigint;
	status?: EscrowDid.ArbitratorStatus;
	minScore?: number;
} & QueryParams): Promise<EscrowDid.ArbitratorProfile[]> => {
	const { listArbitrators } = await escrowAdminCanister({ identity });

	return await listArbitrators({ offset, limit, status, minScore, ...queryParams });
};

export const deregisterArbitrator = async ({
	identity,
	...queryParams
}: {
	identity: Identity;
} & QueryParams): Promise<EscrowDid.ArbitratorProfile> => {
	const { deregisterArbitrator } = await escrowAdminCanister({ identity });

	return await deregisterArbitrator(queryParams);
};

export const adminRegisterArbitrator = async ({
	identity,
	principal,
	...queryParams
}: {
	identity: Identity;
	principal: Principal;
} & QueryParams): Promise<EscrowDid.ArbitratorProfile> => {
	const { adminRegisterArbitrator } = await escrowAdminCanister({ identity });

	return await adminRegisterArbitrator({ principal, ...queryParams });
};

export const adminSetArbitratorStatus = async ({
	identity,
	principal,
	status,
	...queryParams
}: {
	identity: Identity;
	principal: Principal;
	status: EscrowDid.ArbitratorStatus;
} & QueryParams): Promise<EscrowDid.ArbitratorProfile> => {
	const { adminSetArbitratorStatus } = await escrowAdminCanister({ identity });

	return await adminSetArbitratorStatus({ principal, status, ...queryParams });
};

export const adminTreasuryBalance = async ({
	identity,
	asset,
	...queryParams
}: {
	identity: Identity;
	asset: EscrowDid.Asset;
} & QueryParams): Promise<bigint> => {
	const { adminTreasuryBalance } = await escrowAdminCanister({ identity });

	return await adminTreasuryBalance({ asset, ...queryParams });
};

export const adminTreasuryWithdraw = async ({
	identity,
	asset,
	amount,
	to,
	...queryParams
}: {
	identity: Identity;
	asset: EscrowDid.Asset;
	amount: bigint;
	to: EscrowDid.Account;
} & QueryParams): Promise<bigint> => {
	const { adminTreasuryWithdraw } = await escrowAdminCanister({ identity });

	return await adminTreasuryWithdraw({ asset, amount, to, ...queryParams });
};

const escrowAdminCanister = async ({
	identity
}: {
	identity: Identity;
}): Promise<EscrowAdminCanister> =>
	EscrowAdminCanister.create({
		agent: await getAgent({ identity }),
		canisterId: ESCROW_CANISTER_ID
	});
