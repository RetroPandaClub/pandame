const SHA256_BYTES = 32;

export const bytesToHex = (bytes: Uint8Array): string =>
	Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

// `undefined` for anything that is not exactly 64 hex characters, with or without `0x`.
export const parseSha256 = (hex: string): Uint8Array | undefined => {
	const digits = hex.replace(/^0x/i, '').trim();

	if (digits.length !== 2 * SHA256_BYTES || !/^[0-9a-f]+$/i.test(digits)) {
		return undefined;
	}

	return Uint8Array.from({ length: SHA256_BYTES }, (_, i) =>
		parseInt(digits.slice(2 * i, 2 * i + 2), 16)
	);
};
