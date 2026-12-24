import { retryUntilLoaded } from '$lib/utils/retry.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('retry.utils', () => {
	const load = vi.fn<() => Promise<number>>();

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
		load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(5);
		const onload = vi.fn();
		const onfail = vi.fn();

		retryUntilLoaded({ name: 'the fees', load, onload, onfail });
		await vi.advanceTimersByTimeAsync(9_999);
		expect(load).toHaveBeenCalledOnce();
		expect(onfail).toHaveBeenCalledOnce();

		await vi.advanceTimersByTimeAsync(60_000);
		expect(load).toHaveBeenCalledTimes(2);
		expect(onload).toHaveBeenCalledExactlyOnceWith(5);
	});

	it('should not hand over a value that arrives after it was stopped', async () => {
		load.mockResolvedValue(5);
		const onload = vi.fn();

		retryUntilLoaded({ name: 'the fees', load, onload })();
		await vi.advanceTimersByTimeAsync(0);

		expect(onload).not.toHaveBeenCalled();
	});

	it('should not try again once stopped, even with a read still out', async () => {
		let fail: (err: Error) => void = () => {};
		load.mockImplementation(() => new Promise((_, reject) => (fail = reject)));

		const onfail = vi.fn();

		const stop = retryUntilLoaded({ name: 'the fees', load, onfail });
		stop();
		fail(new Error('offline'));
		await vi.advanceTimersByTimeAsync(60_000);

		expect(load).toHaveBeenCalledOnce();
		expect(onfail).not.toHaveBeenCalled();
	});
});
