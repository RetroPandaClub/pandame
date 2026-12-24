import * as escrowApi from '$lib/api/escrow.api';
import { watchDeal, type DealWatch } from '$lib/services/deal-refresh.services';
import { dealsStore } from '$lib/stores/deals.store';
import { userStore } from '$lib/stores/user.store';
import type { Deal } from '$lib/types/deal';
import { Ed25519KeyIdentity } from '@icp-sdk/core/identity';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/api/escrow.api');
vi.mock('$lib/stores/deals.store', () => ({ dealsStore: { upsert: vi.fn() } }));
vi.mock('$lib/services/identity.services', () => ({
	safeGetIdentityOnce: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate())),
	getIdentityOrAnonymous: vi.fn(() => Promise.resolve(Ed25519KeyIdentity.generate()))
}));

describe('deal-refresh.services', () => {
	describe('watchDeal', () => {
		const dealId = 4n;
		const me = Ed25519KeyIdentity.generate().getPrincipal();
		const dealIn = (status: Deal['status'], recipient = me) =>
			({ id: dealId, status, payer: [], recipient: [recipient] }) as Partial<Deal> as Deal;
		const funded = dealIn({ Funded: null });
		const disputed = dealIn({ Disputed: null });
		const arbitrated = dealIn({ ArbitratedRefunded: null });

		let visibility: DocumentVisibilityState;
		let watch: DealWatch;
		const ondeal = vi.fn();

		const start = () => {
			watch = watchDeal({ dealId, ondeal });
		};

		beforeEach(() => {
			vi.clearAllMocks();
			userStore.set({ key: me.toText(), owner: me.toText() });
			vi.useFakeTimers();
			visibility = 'visible';
			vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
			vi.mocked(escrowApi.getDeal).mockResolvedValue(disputed);
		});

		afterEach(() => {
			watch.stop();
			vi.useRealTimers();
			vi.restoreAllMocks();
		});

		it('should not list a deal of others, which an arbitrator can read', async () => {
			const other = dealIn({ Disputed: null }, Ed25519KeyIdentity.generate().getPrincipal());
			vi.mocked(escrowApi.getDeal).mockResolvedValue(other);
			start();

			await vi.advanceTimersByTimeAsync(10_000);

			expect(ondeal).toHaveBeenCalledWith(other);
			expect(dealsStore.upsert).not.toHaveBeenCalled();
		});

		it('should refresh the deal on a light cadence and hand it to the page and the store', async () => {
			start();

			await vi.advanceTimersByTimeAsync(9_999);
			expect(escrowApi.getDeal).not.toHaveBeenCalled();

			await vi.advanceTimersByTimeAsync(1);
			expect(escrowApi.getDeal).toHaveBeenCalledWith(expect.objectContaining({ dealId }));
			expect(ondeal).toHaveBeenCalledWith(disputed);
			expect(dealsStore.upsert).toHaveBeenCalledWith(disputed);

			await vi.advanceTimersByTimeAsync(10_000);
			expect(escrowApi.getDeal).toHaveBeenCalledTimes(2);
		});

		it('should refresh as soon as the window regains focus or the tab becomes visible', async () => {
			start();

			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(0);
			expect(ondeal).toHaveBeenCalledTimes(1);

			document.dispatchEvent(new Event('visibilitychange'));
			await vi.advanceTimersByTimeAsync(0);
			expect(ondeal).toHaveBeenCalledTimes(2);
		});

		it('should skip refreshes while the tab is hidden', async () => {
			visibility = 'hidden';
			start();

			document.dispatchEvent(new Event('visibilitychange'));
			await vi.advanceTimersByTimeAsync(30_000);

			expect(escrowApi.getDeal).not.toHaveBeenCalled();
		});

		it('should not start a second read while one is in flight', async () => {
			let resolve: (deal: Deal) => void = () => undefined;
			vi.mocked(escrowApi.getDeal).mockReturnValueOnce(
				new Promise((r) => {
					resolve = r;
				})
			);
			start();

			window.dispatchEvent(new Event('focus'));
			document.dispatchEvent(new Event('visibilitychange'));
			await vi.advanceTimersByTimeAsync(0);
			expect(escrowApi.getDeal).toHaveBeenCalledTimes(1);

			resolve(funded);
			await vi.advanceTimersByTimeAsync(0);
			expect(ondeal).toHaveBeenCalledWith(funded);
		});

		it('should drop a read that started before a forced refresh, so it cannot undo an action', async () => {
			let resolveOld: (deal: Deal) => void = () => undefined;
			vi.mocked(escrowApi.getDeal)
				.mockReturnValueOnce(
					new Promise((r) => {
						resolveOld = r;
					})
				)
				.mockResolvedValueOnce(disputed);
			start();

			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(0);
			await watch.refresh();
			expect(ondeal).toHaveBeenCalledWith(disputed);

			resolveOld(funded);
			await vi.advanceTimersByTimeAsync(0);
			expect(ondeal).toHaveBeenCalledTimes(1);
			expect(dealsStore.upsert).not.toHaveBeenCalledWith(funded);
		});

		it('should stop by itself once the deal is terminal', async () => {
			vi.mocked(escrowApi.getDeal).mockResolvedValueOnce(disputed).mockResolvedValue(arbitrated);
			start();

			await vi.advanceTimersByTimeAsync(20_000);
			expect(ondeal).toHaveBeenLastCalledWith(arbitrated);

			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(60_000);
			expect(escrowApi.getDeal).toHaveBeenCalledTimes(2);
		});

		it('should stop when the page unmounts, ignoring a read still in flight', async () => {
			let resolve: (deal: Deal) => void = () => undefined;
			vi.mocked(escrowApi.getDeal).mockReturnValueOnce(
				new Promise((r) => {
					resolve = r;
				})
			);
			start();

			window.dispatchEvent(new Event('focus'));
			await vi.advanceTimersByTimeAsync(0);
			watch.stop();
			resolve(funded);
			await vi.advanceTimersByTimeAsync(60_000);

			expect(ondeal).not.toHaveBeenCalled();
			expect(escrowApi.getDeal).toHaveBeenCalledTimes(1);
		});

		it('should keep the last snapshot after a failed read and retry on the next tick', async () => {
			const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			vi.mocked(escrowApi.getDeal).mockRejectedValueOnce(new Error('offline'));
			start();

			await vi.advanceTimersByTimeAsync(10_000);
			expect(ondeal).not.toHaveBeenCalled();
			expect(consoleError).toHaveBeenCalled();

			await vi.advanceTimersByTimeAsync(10_000);
			expect(ondeal).toHaveBeenCalledWith(disputed);
		});
	});
});
