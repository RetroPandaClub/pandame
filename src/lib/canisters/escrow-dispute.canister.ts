import type { EscrowDid, EscrowService } from '$declarations';
import { escrowServices, unwrap } from '$lib/canisters/escrow-services.canister';
import type { CreateCanisterOptions } from '$lib/types/canister';
import { Canister, type QueryParams } from '@dfinity/utils';

export class EscrowDisputeCanister extends Canister<EscrowService> {
	static create(options: CreateCanisterOptions<EscrowService>) {
		const { service, certifiedService, canisterId } = escrowServices(options);

		return new EscrowDisputeCanister(canisterId, service, certifiedService);
	}

	openDispute = async ({
		dealId,
		...queryParams
	}: {
		dealId: bigint;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { open_dispute } = this.caller(queryParams);

		return unwrap(await open_dispute({ deal_id: dealId }), 'open dispute');
	};

	getDispute = async ({
		disputeId,
		...queryParams
	}: {
		disputeId: bigint;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { get_dispute } = this.caller(queryParams);

		return unwrap(await get_dispute(disputeId), 'get dispute');
	};

	listMyDisputes = async ({
		offset,
		limit,
		phase,
		...queryParams
	}: {
		offset?: bigint;
		limit?: bigint;
		phase?: EscrowDid.DisputePhase;
	} & QueryParams): Promise<EscrowDid.DisputeView[]> => {
		const { list_my_disputes } = this.caller(queryParams);

		return await list_my_disputes({
			offset: offset === undefined ? [] : [offset],
			limit: limit === undefined ? [] : [limit],
			phase: phase === undefined ? [] : [phase]
		});
	};

	submitEvidence = async ({
		disputeId,
		note,
		artefactUrl,
		artefactSha256,
		...queryParams
	}: {
		disputeId: bigint;
		note?: string;
		artefactUrl?: string;
		artefactSha256?: Uint8Array;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { submit_evidence } = this.caller(queryParams);

		return unwrap(
			await submit_evidence({
				dispute_id: disputeId,
				note: note === undefined ? [] : [note],
				artefact_url: artefactUrl === undefined ? [] : [artefactUrl],
				artefact_sha256: artefactSha256 === undefined ? [] : [artefactSha256]
			}),
			'submit evidence'
		);
	};

	castVote = async ({
		disputeId,
		vote,
		...queryParams
	}: {
		disputeId: bigint;
		vote: EscrowDid.Vote;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { cast_vote } = this.caller(queryParams);

		return unwrap(await cast_vote({ dispute_id: disputeId, vote }), 'cast vote');
	};

	finalizeDispute = async ({
		disputeId,
		...queryParams
	}: {
		disputeId: bigint;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { finalize_dispute } = this.caller(queryParams);

		return unwrap(await finalize_dispute({ dispute_id: disputeId }), 'finalize dispute');
	};

	withdrawDispute = async ({
		disputeId,
		proposal,
		...queryParams
	}: {
		disputeId: bigint;
		proposal: EscrowDid.Vote | undefined;
	} & QueryParams): Promise<EscrowDid.DisputeView> => {
		const { withdraw_dispute } = this.caller(queryParams);

		return unwrap(
			await withdraw_dispute({
				dispute_id: disputeId,
				proposal: proposal === undefined ? [] : [proposal]
			}),
			'withdraw dispute'
		);
	};
}
