// Avatars are stored inline in the profile doc; center-crop +
// downscale + JPEG-compress here keeps the payload well under Juno's
// 2 MB doc limit so reads stay fast.

// Sharp on a 4x screen.
const MAX_SIZE_PX = 512;
const QUALITY = 0.85;
const MIME = 'image/jpeg';
const ACCEPTED_PREFIX = 'image/';

/** Hard ceiling on the produced base64 payload. ~340 KB raw ≈ 256 KB JPEG. */
export const MAX_AVATAR_DATA_URL_BYTES = 340_000;

export class AvatarPipelineError extends Error {
	constructor(
		public readonly reason: 'not-an-image' | 'decode-failed' | 'too-large' | 'canvas-unavailable',
		message: string
	) {
		super(message);
		this.name = 'AvatarPipelineError';
	}
}

// Throws typed `AvatarPipelineError` so callers can branch on
// `err.reason` for user-friendly messaging.
export const fileToAvatarDataUrl = async (file: File): Promise<string> => {
	if (!file.type.startsWith(ACCEPTED_PREFIX)) {
		throw new AvatarPipelineError('not-an-image', `Unsupported file type: ${file.type}`);
	}

	const bitmap = await decode(file);
	const dataUrl = renderToDataUrl(bitmap);

	if (typeof bitmap.close === 'function') {
		bitmap.close();
	}

	if (dataUrl.length > MAX_AVATAR_DATA_URL_BYTES) {
		throw new AvatarPipelineError(
			'too-large',
			`Encoded avatar is ${dataUrl.length} bytes (>${MAX_AVATAR_DATA_URL_BYTES})`
		);
	}

	return dataUrl;
};

const decode = async (file: File): Promise<ImageBitmap> => {
	if (typeof createImageBitmap !== 'function') {
		throw new AvatarPipelineError('canvas-unavailable', 'createImageBitmap is not available');
	}
	try {
		return await createImageBitmap(file);
	} catch (err) {
		throw new AvatarPipelineError(
			'decode-failed',
			`Browser could not decode ${file.type}: ${(err as Error).message ?? 'unknown error'}`
		);
	}
};

const renderToDataUrl = (bitmap: ImageBitmap): string => {
	const side = Math.min(bitmap.width, bitmap.height);
	const sx = (bitmap.width - side) / 2;
	const sy = (bitmap.height - side) / 2;
	const dim = Math.min(side, MAX_SIZE_PX);

	const canvas = document.createElement('canvas');
	canvas.width = dim;
	canvas.height = dim;
	const ctx = canvas.getContext('2d');
	if (ctx === null) {
		throw new AvatarPipelineError('canvas-unavailable', '2D canvas context is unavailable');
	}
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, dim, dim);

	return canvas.toDataURL(MIME, QUALITY);
};
