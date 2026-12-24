import {
	idlFactoryCertifiedEscrow,
	idlFactoryEscrow,
	type EscrowDid,
	type EscrowService
} from '$declarations';
import type { CreateCanisterOptions } from '$lib/types/canister';
import { createServices, jsonReplacer } from '@dfinity/utils';

// Preserves the original `EscrowError` payload so call sites can
// branch on the variant tag instead of regex'ing the JSON message.
export class EscrowCanisterError extends Error {
	readonly variant: EscrowDid.EscrowError;
	readonly op: string;

	constructor(op: string, variant: EscrowDid.EscrowError) {
		super(`Failed to ${op}: ${JSON.stringify(variant, jsonReplacer)}`);
		this.name = 'EscrowCanisterError';
		this.op = op;
		this.variant = variant;
	}
}

export const unwrap = <T>(result: { Ok: T } | { Err: EscrowDid.EscrowError }, op: string): T => {
	if ('Ok' in result) {
		return result.Ok;
	}

	throw new EscrowCanisterError(op, result.Err);
};

// The three wrappers of the escrow (deals, disputes, admin) talk to one canister.
export const escrowServices = (options: CreateCanisterOptions<EscrowService>) =>
	createServices<EscrowService>({
		options,
		idlFactory: idlFactoryEscrow,
		certifiedIdlFactory: idlFactoryCertifiedEscrow
	});
