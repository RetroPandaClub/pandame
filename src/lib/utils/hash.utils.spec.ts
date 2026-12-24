import { bytesToHex, parseSha256 } from '$lib/utils/hash.utils';
import { describe, expect, it } from 'vitest';

const hex = '00ff'.repeat(16);

describe('hash.utils', () => {
	it('should read a hash and write it back', () => {
		const bytes = parseSha256(hex);

		expect(bytes).toHaveLength(32);
		expect(bytesToHex(bytes ?? new Uint8Array())).toBe(hex);
	});

	it('should accept the 0x prefix and capital letters', () => {
		expect(parseSha256(`0x${hex.toUpperCase()}`)).toEqual(parseSha256(hex));
	});

	it.each(['', '0x', hex.slice(1), `${hex}0`, `zz${hex.slice(2)}`])('should refuse %j', (text) => {
		expect(parseSha256(text)).toBeUndefined();
	});
});
