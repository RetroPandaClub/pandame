import { createCamera } from '$lib/utils/camera.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('camera.utils', () => {
	const getUserMedia = vi.fn();

	const fakeStream = () => {
		const track = () => ({ stop: vi.fn() }) as Partial<MediaStreamTrack> as MediaStreamTrack;
		const tracks = [track(), track()];
		const stream = { getTracks: () => tracks } as Partial<MediaStream> as MediaStream;

		return { stream, tracks };
	};

	beforeEach(() => {
		getUserMedia.mockReset();
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
	});

	afterEach(() => vi.unstubAllGlobals());

	it('should hand over the stream and stop every track when let go', async () => {
		const { stream, tracks } = fakeStream();
		getUserMedia.mockResolvedValue(stream);
		const camera = createCamera();

		expect(await camera.start({ video: true })).toBe(stream);
		expect(tracks[0].stop).not.toHaveBeenCalled();

		camera.stop();

		tracks.forEach((track) => expect(track.stop).toHaveBeenCalledOnce());
	});

	it('should stop a stream granted after the camera was let go', async () => {
		const { stream, tracks } = fakeStream();
		let grant: (value: MediaStream) => void = () => {};
		getUserMedia.mockImplementation(() => new Promise((resolve) => (grant = resolve)));
		const camera = createCamera();

		const late = camera.start({ video: true });
		camera.stop();
		grant(stream);

		expect(await late).toBeUndefined();
		tracks.forEach((track) => expect(track.stop).toHaveBeenCalledOnce());
	});

	it('should keep only the latest of two requests', async () => {
		const first = fakeStream();
		const second = fakeStream();
		let grant: (value: MediaStream) => void = () => {};
		getUserMedia
			.mockImplementationOnce(() => new Promise((resolve) => (grant = resolve)))
			.mockResolvedValueOnce(second.stream);
		const camera = createCamera();

		const late = camera.start({ video: true });
		expect(await camera.start({ video: true })).toBe(second.stream);
		grant(first.stream);

		expect(await late).toBeUndefined();
		expect(first.tracks[0].stop).toHaveBeenCalledOnce();
		expect(second.tracks[0].stop).not.toHaveBeenCalled();
	});

	it('should report a refusal, unless the camera was let go meanwhile', async () => {
		getUserMedia.mockImplementation(() => Promise.reject(new Error('denied')));
		const camera = createCamera();

		await expect(camera.start({ video: true })).rejects.toThrow('denied');

		const late = camera.start({ video: true });
		camera.stop();
		expect(await late).toBeUndefined();
	});
});
