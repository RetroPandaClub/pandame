import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { DISPUTES_PAGE_SIZE } from '$lib/constants/dispute.constants';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import { disputesStore } from '$lib/stores/disputes.store';
import { emit } from '$lib/utils/events.utils';

const reflectDispute = (dispute: EscrowDid.DisputeView): void => {
	disputesStore.upsert(dispute);
	emit({ message: 'pandameReloadDeals' });
};

export const openDispute = async ({
	dealId
}: {
	dealId: bigint;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.openDispute({ identity, dealId });
	reflectDispute(updated);
	return updated;
};

export const getDispute = async ({
	disputeId
}: {
	disputeId: bigint;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getDispute({ identity, disputeId });
};

// Puts one dispute in `disputesStore` without waiting for the list poll.
export const loadDispute = async ({ disputeId }: { disputeId: bigint }): Promise<void> => {
	disputesStore.upsert(await getDispute({ disputeId }));
};

export const getPublicDispute = async ({
	disputeId
}: {
	disputeId: bigint;
}): Promise<EscrowDid.PublicDisputeView> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getPublicDispute({ identity, disputeId });
};

export const listMyDisputes = async ({
	offset,
	limit,
	phase
}: {
	offset?: bigint;
	limit?: bigint;
	phase?: EscrowDid.DisputePhase;
} = {}): Promise<EscrowDid.DisputeView[]> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.listMyDisputes({ identity, offset, limit, phase });
};

// The canister answers one page at a time; a missing page would leave a deal
// without its dispute, so read pages until one comes back short.
export const listAllMyDisputes = async (): Promise<EscrowDid.DisputeView[]> => {
	const disputes: EscrowDid.DisputeView[] = [];

	for (let offset = 0n; ; offset += DISPUTES_PAGE_SIZE) {
		const page = await listMyDisputes({ offset, limit: DISPUTES_PAGE_SIZE });
		disputes.push(...page);

		if (BigInt(page.length) < DISPUTES_PAGE_SIZE) {
			return disputes;
		}
	}
};

export const submitEvidence = async ({
	disputeId,
	note,
	artefactUrl,
	artefactSha256
}: {
	disputeId: bigint;
	note?: string;
	artefactUrl?: string;
	artefactSha256?: Uint8Array;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.submitEvidence({
		identity,
		disputeId,
		note,
		artefactUrl,
		artefactSha256
	});
	reflectDispute(updated);
	return updated;
};

export const castVote = async ({
	disputeId,
	vote
}: {
	disputeId: bigint;
	vote: EscrowDid.Vote;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.castVote({ identity, disputeId, vote });
	reflectDispute(updated);
	return updated;
};

export const finalizeDispute = async ({
	disputeId
}: {
	disputeId: bigint;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.finalizeDispute({ identity, disputeId });
	reflectDispute(updated);
	return updated;
};

export const withdrawDispute = async ({
	disputeId,
	proposal
}: {
	disputeId: bigint;
	proposal: EscrowDid.Vote | undefined;
}): Promise<EscrowDid.DisputeView> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.withdrawDispute({ identity, disputeId, proposal });
	reflectDispute(updated);
	return updated;
};
