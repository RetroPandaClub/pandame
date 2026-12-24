const RETRY_DELAY_MS = 10_000;

/**
 * Runs `load` until it succeeds once, waiting between attempts. For a read a
 * page cannot work without: one failure would otherwise last until the user
 * reloads the app. Returns the function that stops trying.
 */
export const retryUntilLoaded = ({
	name,
	load
}: {
	/** Says in the console what did not load. */
	name: string;
	load: () => Promise<void>;
}): (() => void) => {
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const attempt = async () => {
		try {
			await load();
		} catch (err) {
			console.error(`Failed to load ${name}:`, err);

			if (!stopped) {
				timer = setTimeout(attempt, RETRY_DELAY_MS);
			}
		}
	};

	attempt();

	return () => {
		stopped = true;
		clearTimeout(timer);
	};
};
