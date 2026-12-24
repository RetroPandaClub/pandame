import type { EscrowDid, EscrowService } from '$declarations';
import { escrowServices, unwrap } from '$lib/canisters/escrow-services.canister';
import type { CreateCanisterOptions } from '$lib/types/canister';
import { Canister, type QueryParams } from '@dfinity/utils';
import type { Principal } from '@icp-sdk/core/principal';

export class EscrowAdminCanister extends Canister<EscrowService> {
	static create(options: CreateCanisterOptions<EscrowService>) {
		const { service, certifiedService, canisterId } = escrowServices(options);

		return new EscrowAdminCanister(canisterId, service, certifiedService);
	}

	getArbitrator = async ({
		principal,
		...queryParams
	}: {
		principal: Principal;
	} & QueryParams): Promise<EscrowDid.ArbitratorProfile | undefined> => {
		const { get_arbitrator } = this.caller(queryParams);

		const result = await get_arbitrator(principal);

		return result.length === 0 ? undefined : result[0];
	};

	listArbitrators = async ({
		offset,
		limit,
		status,
		minScore,
		...queryParams
	}: {
		offset?: bigint;
		limit?: bigint;
		status?: EscrowDid.ArbitratorStatus;
		minScore?: number;
	} & QueryParams): Promise<EscrowDid.ArbitratorProfile[]> => {
		const { list_arbitrators } = this.caller(queryParams);

		return await list_arbitrators({
			offset: offset === undefined ? [] : [offset],
			limit: limit === undefined ? [] : [limit],
			status: status === undefined ? [] : [status],
			min_score: minScore === undefined ? [] : [minScore]
		});
	};

	deregisterArbitrator = async (
		queryParams?: QueryParams
	): Promise<EscrowDid.ArbitratorProfile> => {
		const { deregister_arbitrator } = this.caller(queryParams ?? {});

		return unwrap(await deregister_arbitrator(), 'deregister arbitrator');
	};

	adminRegisterArbitrator = async ({
		principal,
		...queryParams
	}: {
		principal: Principal;
	} & QueryParams): Promise<EscrowDid.ArbitratorProfile> => {
		const { admin_register_arbitrator } = this.caller(queryParams);

		return unwrap(await admin_register_arbitrator({ principal }), 'admin register arbitrator');
	};

	adminSetArbitratorStatus = async ({
		principal,
		status,
		...queryParams
	}: {
		principal: Principal;
		status: EscrowDid.ArbitratorStatus;
	} & QueryParams): Promise<EscrowDid.ArbitratorProfile> => {
		const { admin_set_arbitrator_status } = this.caller(queryParams);

		return unwrap(
			await admin_set_arbitrator_status({ principal, status }),
			'admin set arbitrator status'
		);
	};

	adminTreasuryBalance = async ({
		asset,
		...queryParams
	}: {
		asset: EscrowDid.Asset;
	} & QueryParams): Promise<bigint> => {
		const { admin_treasury_balance } = this.caller(queryParams);

		return unwrap(await admin_treasury_balance({ asset }), 'read treasury balance');
	};

	adminTreasuryWithdraw = async ({
		asset,
		amount,
		to,
		...queryParams
	}: {
		asset: EscrowDid.Asset;
		amount: bigint;
		to: EscrowDid.Account;
	} & QueryParams): Promise<bigint> => {
		const { admin_treasury_withdraw } = this.caller(queryParams);

		// No `created_at_time_ns`: the canister stamps its own time, as before, so
		// a resend is a new withdrawal rather than a recognised retry.
		return unwrap(
			await admin_treasury_withdraw({ asset, amount, to, created_at_time_ns: [] }),
			'withdraw from treasury'
		);
	};
}
