import type { EscrowDid } from '$declarations';
import { getAgent } from '$lib/actors/agents.ic';
import { EscrowDisputeCanister } from '$lib/canisters/escrow-dispute.canister';
import { ESCROW_CANISTER_ID } from '$lib/constants/canisters.constants';
import type { QueryParams } from '@dfinity/utils';
import type { Identity } from '@icp-sdk/core/agent';

export const openDispute = async ({
	identity,
	dealId,
	...queryParams
}: {
	identity: Identity;
	dealId: bigint;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { openDispute } = await escrowDisputeCanister({ identity });

	return await openDispute({ dealId, ...queryParams });
};

export const getDispute = async ({
	identity,
	disputeId,
	...queryParams
}: {
	identity: Identity;
	disputeId: bigint;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { getDispute } = await escrowDisputeCanister({ identity });

	return await getDispute({ disputeId, ...queryParams });
};

export const listMyDisputes = async ({
	identity,
	offset,
	limit,
	phase,
	...queryParams
}: {
	identity: Identity;
	offset?: bigint;
	limit?: bigint;
	phase?: EscrowDid.DisputePhase;
} & QueryParams): Promise<EscrowDid.DisputeView[]> => {
	const { listMyDisputes } = await escrowDisputeCanister({ identity });

	return await listMyDisputes({ offset, limit, phase, ...queryParams });
};

export const submitEvidence = async ({
	identity,
	disputeId,
	note,
	artefactUrl,
	artefactSha256,
	...queryParams
}: {
	identity: Identity;
	disputeId: bigint;
	note?: string;
	artefactUrl?: string;
	artefactSha256?: Uint8Array;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { submitEvidence } = await escrowDisputeCanister({ identity });

	return await submitEvidence({
		disputeId,
		note,
		artefactUrl,
		artefactSha256,
		...queryParams
	});
};

export const castVote = async ({
	identity,
	disputeId,
	vote,
	...queryParams
}: {
	identity: Identity;
	disputeId: bigint;
	vote: EscrowDid.Vote;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { castVote } = await escrowDisputeCanister({ identity });

	return await castVote({ disputeId, vote, ...queryParams });
};

export const finalizeDispute = async ({
	identity,
	disputeId,
	...queryParams
}: {
	identity: Identity;
	disputeId: bigint;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { finalizeDispute } = await escrowDisputeCanister({ identity });

	return await finalizeDispute({ disputeId, ...queryParams });
};

export const withdrawDispute = async ({
	identity,
	disputeId,
	proposal,
	...queryParams
}: {
	identity: Identity;
	disputeId: bigint;
	proposal: EscrowDid.Vote | undefined;
} & QueryParams): Promise<EscrowDid.DisputeView> => {
	const { withdrawDispute } = await escrowDisputeCanister({ identity });

	return await withdrawDispute({ disputeId, proposal, ...queryParams });
};

const escrowDisputeCanister = async ({
	identity
}: {
	identity: Identity;
}): Promise<EscrowDisputeCanister> =>
	EscrowDisputeCanister.create({
		agent: await getAgent({ identity }),
		canisterId: ESCROW_CANISTER_ID
	});
