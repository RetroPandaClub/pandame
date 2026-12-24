import { parseDealId, parsePrincipal } from '$lib/utils/parse.utils';
import { describe, expect, it } from 'vitest';

describe('parse.utils', () => {
	describe('parsePrincipal', () => {
		it('should read a principal, spaces around it included', () => {
			expect(parsePrincipal(' ryjl3-tyaaa-aaaaa-aaaba-cai\n')?.toText()).toBe(
				'ryjl3-tyaaa-aaaaa-aaaba-cai'
			);
		});

		it.each([undefined, '', '  ', 'not a principal', 'ryjl3-tyaaa-aaaaa-aaaba-caa'])(
			'should give undefined for %j',
			(text) => {
				expect(parsePrincipal(text)).toBeUndefined();
			}
		);
	});

	describe('parseDealId', () => {
		it('should read a deal id', () => {
			expect(parseDealId('0')).toBe(0n);
			expect(parseDealId('18446744073709551615')).toBe(18_446_744_073_709_551_615n);
		});

		it.each([undefined, '', '-1', '0x10', '1.5', ' 1', 'abc', '18446744073709551616'])(
			'should give undefined for %j',
			(text) => {
				expect(parseDealId(text)).toBeUndefined();
			}
		);
	});
});
