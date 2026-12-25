import { oneAtATime } from '$lib/utils/turn.utils';
import { describe, expect, it, vi } from 'vitest';

describe('turn.utils', () => {
	it('should start a run only when the one before has ended', async () => {
		const inTurn = oneAtATime();
		let end: (value: string) => void = () => {};
		const second = vi.fn(() => Promise.resolve('second'));

		const first = inTurn(() => new Promise<string>((resolve) => (end = resolve)));
		const next = inTurn(second);
		await Promise.resolve();
		expect(second).not.toHaveBeenCalled();

		end('first');
		await expect(Promise.all([first, next])).resolves.toEqual(['first', 'second']);
	});

	it('should hand a failure to its caller and go on', async () => {
		const inTurn = oneAtATime();

		await expect(inTurn(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
		await expect(inTurn(() => Promise.resolve(1))).resolves.toBe(1);
	});
});
