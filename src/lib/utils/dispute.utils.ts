import {
	DisputeOutcomes,
	DisputePhases,
	type DisputeOutcomeName,
	type DisputePhaseName,
	type VoteName
} from '$lib/enums/dispute';
import type {
	Dispute,
	DisputeOutcome,
	DisputePhase,
	DisputeTally,
	PublicDispute,
	Vote
} from '$lib/types/dispute';
import { variantKey } from '$lib/utils/variant.utils';
import { fromNullable } from '@dfinity/utils';
import type { Principal } from '@icp-sdk/core/principal';

export const disputePhase = (
	dispute: Pick<Dispute, 'phase'> | Pick<PublicDispute, 'phase'>
): DisputePhaseName =>
	variantKey<DisputePhaseName>(dispute.phase as Record<DisputePhaseName, unknown>);

// The deadline that is live now: evidence first, then voting, which also
// marks the finalize window once the dispute is resolved.
export const disputeDeadline = (
	dispute: Pick<Dispute, 'phase' | 'evidence_deadline_ns' | 'voting_deadline_ns'>,
	t: I18n
): { label: string; deadlineNs: bigint } => {
	const phase = disputePhase(dispute);

	if (phase === DisputePhases.Evidence) {
		return { label: t.dispute.field_evidence_deadline, deadlineNs: dispute.evidence_deadline_ns };
	}

	return {
		label:
			phase === DisputePhases.Voting
				? t.dispute.field_voting_deadline
				: t.dispute.field_resolved_at,
		deadlineNs: dispute.voting_deadline_ns
	};
};

// The windows follow the clock, not only the stored phase: the canister moves a
// dispute from Evidence to Voting on its next call, not at the deadline.
type DisputeClock = Pick<Dispute, 'phase' | 'evidence_deadline_ns' | 'voting_deadline_ns'>;

export const isEvidenceOpen = (dispute: DisputeClock, nowNs: bigint): boolean =>
	disputePhase(dispute) === DisputePhases.Evidence && nowNs < dispute.evidence_deadline_ns;

export const isVotingOpen = (dispute: DisputeClock, nowNs: bigint): boolean =>
	disputePhase(dispute) !== DisputePhases.Resolved &&
	nowNs >= dispute.evidence_deadline_ns &&
	nowNs < dispute.voting_deadline_ns;

export const isFinalizable = (dispute: DisputeClock, nowNs: bigint): boolean =>
	disputePhase(dispute) !== DisputePhases.Resolved && nowNs >= dispute.voting_deadline_ns;

export const phaseName = (phase: DisputePhase): DisputePhaseName =>
	variantKey<DisputePhaseName>(phase as Record<DisputePhaseName, unknown>);

export const voteName = (vote: Vote): VoteName =>
	variantKey<VoteName>(vote as Record<VoteName, unknown>);

export const outcomeName = (outcome: DisputeOutcome): DisputeOutcomeName =>
	variantKey<DisputeOutcomeName>(outcome as Record<DisputeOutcomeName, unknown>);

// `Withdrawn` carries no tally; return `undefined` rather than a fake 0/0/0.
export const tallyOf = (outcome: DisputeOutcome): DisputeTally | undefined => {
	if ('Settled' in outcome) {
		return outcome.Settled;
	}
	if ('Refunded' in outcome) {
		return outcome.Refunded;
	}
	if ('NoQuorum' in outcome) {
		return outcome.NoQuorum;
	}
	return undefined;
};

export const withdrawnVote = (outcome: DisputeOutcome): Vote | undefined =>
	'Withdrawn' in outcome ? outcome.Withdrawn.agreed : undefined;

export const isOnPanel = (
	dispute: Pick<Dispute, 'panel'>,
	principal: Principal | undefined
): boolean => {
	if (principal === undefined) {
		return false;
	}
	const text = principal.toText();
	return dispute.panel.some((member) => member.principal.toText() === text);
};

// `undefined` covers both "not on the panel" and "on the panel but hasn't voted yet".
export const myVote = (
	dispute: Pick<Dispute, 'panel'>,
	principal: Principal | undefined
): Vote | undefined => {
	if (principal === undefined) {
		return undefined;
	}
	const text = principal.toText();
	const member = dispute.panel.find((m) => m.principal.toText() === text);
	if (member === undefined) {
		return undefined;
	}
	return fromNullable(member.vote);
};

export const VOTE_CC: Vote = { ConcludedCorrectly: null };
export const VOTE_IC: Vote = { IncorrectlyConcluded: null };
export const VOTE_ABSTAIN: Vote = { Abstain: null };

const VOTE_BY_NAME: Record<VoteName, Vote> = {
	ConcludedCorrectly: VOTE_CC,
	IncorrectlyConcluded: VOTE_IC,
	Abstain: VOTE_ABSTAIN
};

export const voteFromName = (name: VoteName): Vote => VOTE_BY_NAME[name];

// True iff the outcome releases funds to the recipient
// (`Settled`, or `Withdrawn(ConcludedCorrectly)`).
export const isSettlingOutcome = (outcome: DisputeOutcome): boolean => {
	const name = outcomeName(outcome);
	if (name === DisputeOutcomes.Settled) {
		return true;
	}
	if (name === DisputeOutcomes.Withdrawn) {
		const agreed = withdrawnVote(outcome);
		return agreed !== undefined && voteName(agreed) === 'ConcludedCorrectly';
	}
	return false;
};
