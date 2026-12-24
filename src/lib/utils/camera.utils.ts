export interface Camera {
	/** The stream, or `undefined` when the camera was let go before the browser answered. */
	start: (constraints: MediaStreamConstraints) => Promise<MediaStream | undefined>;
	stop: () => void;
}

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

/**
 * One camera at a time, always released. The browser may take as long as the
 * user does to grant it, so a stream that arrives after `stop` is stopped at
 * once and never handed over.
 */
export const createCamera = (): Camera => {
	let request = 0;
	let current: MediaStream | undefined;

	const stop = () => {
		request++;

		if (current !== undefined) {
			stopTracks(current);
			current = undefined;
		}
	};

	const start = async (constraints: MediaStreamConstraints) => {
		stop();
		const mine = request;

		try {
			const stream = await navigator.mediaDevices.getUserMedia(constraints);

			if (mine !== request) {
				stopTracks(stream);
				return undefined;
			}

			current = stream;
			return stream;
		} catch (err) {
			// Nobody is waiting for this answer any more.
			if (mine !== request) {
				return undefined;
			}

			throw err;
		}
	};

	return { start, stop };
};
