import { fileToAvatarDataUrl, MAX_AVATAR_DATA_URL_BYTES } from '$lib/utils/image.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('image.utils', () => {
	const drawImage = vi.fn();
	const photo = new File(['x'], 'photo.png', { type: 'image/png' });

	const encodeTo = (dataUrl: string) =>
		vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(dataUrl);

	beforeEach(() => {
		drawImage.mockClear();
		vi.stubGlobal(
			'createImageBitmap',
			vi.fn(() => Promise.resolve({ width: 2000, height: 1000, close: vi.fn() }))
		);
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
			drawImage,
			fillRect: vi.fn()
		} as Partial<CanvasRenderingContext2D> as CanvasRenderingContext2D & GPUCanvasContext);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('should crop the centre square and scale it down', async () => {
		encodeTo('data:image/jpeg;base64,AA');

		expect(await fileToAvatarDataUrl(photo)).toBe('data:image/jpeg;base64,AA');
		expect(drawImage).toHaveBeenCalledWith(expect.anything(), 500, 0, 1000, 1000, 0, 0, 512, 512);
	});

	it('should refuse a file that is not an image', async () => {
		const text = new File(['x'], 'note.txt', { type: 'text/plain' });

		await expect(fileToAvatarDataUrl(text)).rejects.toMatchObject({ reason: 'not-an-image' });
	});

	it('should say so when the browser cannot read the image', async () => {
		vi.mocked(createImageBitmap).mockRejectedValueOnce(new Error('broken'));

		await expect(fileToAvatarDataUrl(photo)).rejects.toMatchObject({ reason: 'decode-failed' });
	});

	it('should refuse a result over the limit the canister accepts', async () => {
		encodeTo('x'.repeat(MAX_AVATAR_DATA_URL_BYTES));
		await expect(fileToAvatarDataUrl(photo)).resolves.toHaveLength(MAX_AVATAR_DATA_URL_BYTES);

		encodeTo('x'.repeat(MAX_AVATAR_DATA_URL_BYTES + 1));
		await expect(fileToAvatarDataUrl(photo)).rejects.toMatchObject({ reason: 'too-large' });
	});
});
