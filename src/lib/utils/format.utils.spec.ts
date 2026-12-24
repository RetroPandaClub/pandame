import en from '$lib/i18n/en.json';
import type { Token } from '$lib/types/token';
import {
	formatBadgeCount,
	formatCountdown,
	formatTokenAmount,
	msToNs,
	nsToDate,
	parseTokenAmount,
	shortPrincipal
} from '$lib/utils/format.utils';
import { Principal } from '@icp-sdk/core/principal';
import { describe, expect, it } from 'vitest';

// A token as an ICP-like ledger describes it.
const icp: Token = {
	ledgerCanisterId: 'ryjl3-tyaaa-aaaaa-aaaba-cai',
	symbol: 'ICP',
	name: 'Internet Computer',
	decimals: 8
};

describe('format.utils', () => {
	describe('formatTokenAmount', () => {
		it('formats whole units', () => {
			expect(formatTokenAmount(100_000_000n, icp)).toBe('1 ICP');
		});

		it('formats fractional units and trims trailing zeros', () => {
			expect(formatTokenAmount(150_000_000n, icp)).toBe('1.5 ICP');
			expect(formatTokenAmount(123_456_780n, icp)).toBe('1.2345678 ICP');
		});

		it('formats zero', () => {
			expect(formatTokenAmount(0n, icp)).toBe('0 ICP');
		});

		it('formats negative amounts', () => {
			expect(formatTokenAmount(-50_000_000n, icp)).toBe('-0.5 ICP');
		});
	});

	describe('parseTokenAmount', () => {
		it('parses whole numbers', () => {
			expect(parseTokenAmount('1', icp)).toBe(100_000_000n);
		});

		it('parses fractional input up to the token decimals', () => {
			expect(parseTokenAmount('1.5', icp)).toBe(150_000_000n);
			expect(parseTokenAmount('0.00000001', icp)).toBe(1n);
		});

		it('truncates input beyond the token decimals', () => {
			// 1.234567899 → 1.23456789 (8 decimals for ICP)
			expect(parseTokenAmount('1.234567899', icp)).toBe(123_456_789n);
		});

		it('returns undefined for invalid input', () => {
			expect(parseTokenAmount('', icp)).toBeUndefined();
			expect(parseTokenAmount('abc', icp)).toBeUndefined();
			expect(parseTokenAmount('1.2.3', icp)).toBeUndefined();
			expect(parseTokenAmount('-1', icp)).toBeUndefined();
		});
	});

	describe('nsToDate / msToNs', () => {
		it('round-trips ms ↔ ns', () => {
			const date = new Date('2026-01-01T00:00:00.000Z');
			expect(nsToDate(msToNs(date)).toISOString()).toBe(date.toISOString());
		});

		it('accepts a numeric ms input', () => {
			const ms = 1_700_000_000_000;
			expect(msToNs(ms)).toBe(BigInt(ms) * 1_000_000n);
		});
	});

	describe('shortPrincipal', () => {
		it('shortens long principal text', () => {
			const text = 'aaaaa-bbbbb-ccccc-ddddd-eee';
			expect(shortPrincipal(text)).toBe('aaaaa…d-eee');
		});

		it('returns short principals unchanged', () => {
			expect(shortPrincipal('2vxsx-fae')).toBe('2vxsx-fae');
		});

		it('accepts a Principal instance', () => {
			expect(shortPrincipal(Principal.anonymous())).toBe('2vxsx-fae');
		});
	});

	describe('formatBadgeCount', () => {
		it('shows counts up to nine as they are', () => {
			expect(formatBadgeCount(1)).toBe('1');
			expect(formatBadgeCount(9)).toBe('9');
		});

		it('caps counts above nine at 9+', () => {
			expect(formatBadgeCount(10)).toBe('9+');
			expect(formatBadgeCount(42)).toBe('9+');
		});
	});

	describe('formatCountdown', () => {
		const t: I18n = { lang: 'en', ...en };
		const ms = ({ d = 0, h = 0, m = 0, s = 0 }) => (((d * 24 + h) * 60 + m) * 60 + s) * 1_000;

		it.each([
			[{ d: 5, h: 3, m: 10, s: 59 }, '5d 03h 10m'],
			[{ d: 1 }, '1d 00h 00m'],
			[{ h: 23, m: 59, s: 59 }, '23h 59m 59s'],
			[{ m: 1, s: 5 }, '1m 05s'],
			[{ s: 9 }, '9s'],
			[{}, '0s']
		])('shows %o as %s', (time, shown) => {
			expect(formatCountdown(ms(time), t)).toBe(shown);
		});
	});
});
