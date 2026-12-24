import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { safeGetIdentityOnce } from '$lib/services/identity.services';
import { arbitratorStore } from '$lib/stores/arbitrator.store';
import { readAllPages } from '$lib/utils/pagination.utils';
import type { Principal } from '@icp-sdk/core/principal';

export const getArbitrator = async ({
	principal
}: {
	principal: Principal;
}): Promise<EscrowDid.ArbitratorProfile | undefined> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.getArbitrator({ identity, principal });
};

/**
 * Loads the signed-in user's arbitrator profile (if any) into
 * `arbitratorStore`. Idempotent: safe to call from any route's
 * `$effect`. Maps "not registered" to a `null` store value so the UI
 * can distinguish "not loaded yet" (`undefined`) from "loaded, no
 * profile" (`null`).
 */
export const ensureArbitrator = async ({
	principal
}: {
	principal: Principal;
}): Promise<EscrowDid.ArbitratorProfile | null> => {
	const profile = (await getArbitrator({ principal })) ?? null;

	arbitratorStore.set(profile);

	return profile;
};

// One identity for every page, so a sign-in change mid-load cannot mix two accounts.
export const listAllArbitrators = async (): Promise<EscrowDid.ArbitratorProfile[]> => {
	const identity = await safeGetIdentityOnce();

	return await readAllPages({
		readPage: ({ offset, limit }) => escrowApi.listArbitrators({ identity, offset, limit }),
		idOf: ({ principal }) => principal.toText()
	});
};

export const deregisterArbitrator = async (): Promise<EscrowDid.ArbitratorProfile> => {
	const identity = await safeGetIdentityOnce();

	return await escrowApi.deregisterArbitrator({ identity });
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
