import { retryUntilLoaded } from '$lib/utils/retry.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('retry.utils', () => {
	const load = vi.fn<() => Promise<void>>();

	beforeEach(() => {
		vi.useFakeTimers();
		vi.spyOn(console, 'error').mockImplementation(() => {});
		load.mockReset();
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('should try again after a failure and stop at the first success', async () => {
		load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);

		retryUntilLoaded({ name: 'the fees', load });
		await vi.advanceTimersByTimeAsync(9_999);
		expect(load).toHaveBeenCalledOnce();

		await vi.advanceTimersByTimeAsync(60_000);
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('should not try again once stopped, even with a read still out', async () => {
		let fail: (err: Error) => void = () => {};
		load.mockImplementation(() => new Promise((_, reject) => (fail = reject)));

		const stop = retryUntilLoaded({ name: 'the fees', load });
		stop();
		fail(new Error('offline'));
		await vi.advanceTimersByTimeAsync(60_000);

		expect(load).toHaveBeenCalledOnce();
	});
});
