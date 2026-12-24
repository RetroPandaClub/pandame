import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import { arbitratorStore } from '$lib/stores/arbitrator.store';
import type { Principal } from '@icp-sdk/core/principal';

export const getArbitrator = async ({
	principal
}: {
	principal: Principal;
}): Promise<EscrowDid.ArbitratorProfile | undefined> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getArbitrator({ identity, principal });
};

// Raised by every read, so an answer lands only while its read is the latest.
let latestRead = 0;
let loadedFor: string | undefined;

/**
 * Loads the signed-in user's arbitrator profile (if any) into
 * `arbitratorStore`, emptying it first when the user is not the one it was
 * loaded for. Idempotent: safe to call from any route's
 * `$effect`. Maps "not registered" to a `null` store value so the UI
 * can distinguish "not loaded yet" (`undefined`) from "loaded, no
 * profile" (`null`).
 */
export const ensureArbitrator = async ({ principal }: { principal: Principal }): Promise<void> => {
	const read = ++latestRead;

	if (loadedFor !== principal.toText()) {
		loadedFor = principal.toText();
		arbitratorStore.reset();
	}

	const profile = (await getArbitrator({ principal })) ?? null;

	if (read === latestRead) {
		arbitratorStore.set(profile);
	}
};

/** On sign-out: empties the store, and drops any read still out. */
export const resetArbitrator = (): void => {
	latestRead++;
	loadedFor = undefined;
	arbitratorStore.reset();
};

export const listArbitrators = async ({
	offset,
	limit,
	status,
	minScore
}: {
	offset?: bigint;
	limit?: bigint;
	status?: EscrowDid.ArbitratorStatus;
	minScore?: number;
} = {}): Promise<EscrowDid.ArbitratorProfile[]> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.listArbitrators({ identity, offset, limit, status, minScore });
};

export const deregisterArbitrator = async (): Promise<void> => {
	const identity = await safeGetIdentityOnce();

	const updated = await escrowApi.deregisterArbitrator({ identity });

	// A read that started before would bring the old status back.
	latestRead++;
	arbitratorStore.set(updated);
};

export const adminRegisterArbitrator = async ({
	principal
}: {
	principal: Principal;
}): Promise<EscrowDid.ArbitratorProfile> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.adminRegisterArbitrator({ identity, principal });
};

export const adminSetArbitratorStatus = async ({
	principal,
	status
}: {
	principal: Principal;
	status: EscrowDid.ArbitratorStatus;
}): Promise<EscrowDid.ArbitratorProfile> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.adminSetArbitratorStatus({ identity, principal, status });
};
