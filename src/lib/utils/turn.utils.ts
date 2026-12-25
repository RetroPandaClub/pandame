/**
 * Runs async work one at a time, in the order it was asked for. A run that
 * fails does not stop the next.
 */
export const oneAtATime = (): (<T>(run: () => Promise<T>) => Promise<T>) => {
	let last: Promise<unknown> = Promise.resolve();

	return (run) => {
		const current = last.then(run);
		last = current.catch(() => undefined);

		return current;
	};
};
