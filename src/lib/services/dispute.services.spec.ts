import type { EscrowDid } from '$declarations';
import * as escrowApi from '$lib/api/escrow.api';
import { DISPUTES_PAGE_SIZE } from '$lib/constants/dispute.constants';
import { listAllMyDisputes } from '$lib/services/dispute.services';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { Principal } from '@icp-sdk/core/principal';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

const dispute = (id: bigint): EscrowDid.DisputeView => ({
	id,
	deal_id: id,
	opened_by: Principal.anonymous(),
	opened_at_ns: 0n,
	evidence_deadline_ns: 100n,
	voting_deadline_ns: 200n,
	arbitration_fee: 0n,
	phase: { Evidence: null },
	evidence: [],
	panel: [],
	replaced_arbitrators: [],
	payer_withdraw_proposal: [],
	recipient_withdraw_proposal: [],
	outcome: []
});

const page = (from: number, count: number): EscrowDid.DisputeView[] =>
	Array.from({ length: count }, (_, i) => dispute(BigInt(from + i)));

const fullPage = Number(DISPUTES_PAGE_SIZE);

describe('dispute.services', () => {
	describe('listAllMyDisputes', () => {
		beforeEach(() => {
			vi.mocked(escrowApi.listMyDisputes).mockReset();
		});

		it('should stop after one call when the first page is short', async () => {
			vi.mocked(escrowApi.listMyDisputes).mockResolvedValueOnce(page(0, 3));

			const disputes = await listAllMyDisputes();

			expect(disputes).toHaveLength(3);
			expect(escrowApi.listMyDisputes).toHaveBeenCalledOnce();
		});

		it('should read the next page while pages come back full', async () => {
			vi.mocked(escrowApi.listMyDisputes)
				.mockResolvedValueOnce(page(0, fullPage))
				.mockResolvedValueOnce(page(fullPage, 1));

			const disputes = await listAllMyDisputes();

			expect(disputes.map(({ id }) => id)).toEqual(page(0, fullPage + 1).map(({ id }) => id));
			expect(vi.mocked(escrowApi.listMyDisputes).mock.calls.map(([args]) => args.offset)).toEqual([
				0n,
				DISPUTES_PAGE_SIZE
			]);
		});

		it('should stop on an empty page after an exactly full one', async () => {
			vi.mocked(escrowApi.listMyDisputes)
				.mockResolvedValueOnce(page(0, fullPage))
				.mockResolvedValueOnce([]);

			const disputes = await listAllMyDisputes();

			expect(disputes).toHaveLength(fullPage);
			expect(escrowApi.listMyDisputes).toHaveBeenCalledTimes(2);
		});
	});
});
