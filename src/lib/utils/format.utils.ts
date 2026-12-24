import {
	DAY_IN_MS,
	HOUR_IN_MS,
	MILLISECOND_IN_NANOSECONDS,
	MINUTE_IN_MS,
	SECOND_IN_MS
} from '$lib/constants/app.constants';
import type { Token } from '$lib/types/token';
import { Principal } from '@icp-sdk/core/principal';

export const formatTokenAmount = (amount_e8s: bigint, { decimals, symbol }: Token): string => {
	const negative = amount_e8s < 0n;
	const abs = negative ? -amount_e8s : amount_e8s;

	const factor = 10n ** BigInt(decimals);
	const whole = abs / factor;
	const fraction = abs % factor;

	const fractionStr =
		fraction === 0n ? '' : `.${fraction.toString().padStart(decimals, '0').replace(/0+$/, '')}`;

	const sign = negative ? '-' : '';
	const value = `${sign}${whole.toString()}${fractionStr}`;

	return `${value} ${symbol}`;
};

// Returns `undefined` on invalid input so the caller can surface a
// validation error instead of crashing on `BigInt("NaN")`.
export const parseTokenAmount = (input: string, { decimals }: Token): bigint | undefined => {
	const trimmed = input.trim();

	if (trimmed.length === 0) {
		return undefined;
	}

	if (!/^\d+(\.\d+)?$/.test(trimmed)) {
		return undefined;
	}

	const [whole, fraction = ''] = trimmed.split('.');
	const padded = (fraction + '0'.repeat(decimals)).slice(0, decimals);

	try {
		return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded || '0');
	} catch {
		return undefined;
	}
};

// Lossy for sub-ms data.
export const nsToDate = (ns: bigint): Date => new Date(Number(ns / MILLISECOND_IN_NANOSECONDS));

export const msToNs = (input: Date | number): bigint => {
	const ms = typeof input === 'number' ? input : input.getTime();

	return BigInt(ms) * MILLISECOND_IN_NANOSECONDS;
};

export const shortPrincipal = (principal: Principal | string): string => {
	const text = principal instanceof Principal ? principal.toText() : principal;

	if (text.length <= 13) {
		return text;
	}

	return `${text.slice(0, 5)}…${text.slice(-5)}`;
};

const BADGE_COUNT_MAX = 9;

// A count badge reads `9+` past nine so it keeps its round shape.
export const formatBadgeCount = (count: number): string =>
	count > BADGE_COUNT_MAX ? `${BADGE_COUNT_MAX}+` : String(count);

// The time left, from its largest unit: "5d 03h 10m", "1m 05s", "9s".
export const formatCountdown = (remainingMs: number, t: I18n): string => {
	const days = Math.floor(remainingMs / DAY_IN_MS);
	const hours = Math.floor((remainingMs % DAY_IN_MS) / HOUR_IN_MS);
	const minutes = Math.floor((remainingMs % HOUR_IN_MS) / MINUTE_IN_MS);
	const seconds = Math.floor((remainingMs % MINUTE_IN_MS) / SECOND_IN_MS);

	const pad = (value: number) => String(value).padStart(2, '0');

	if (days > 0) {
		return t.core.text.countdown_days
			.replace('{days}', String(days))
			.replace('{hours}', pad(hours))
			.replace('{minutes}', pad(minutes));
	}

	if (hours > 0) {
		return t.core.text.countdown_hours
			.replace('{hours}', String(hours))
			.replace('{minutes}', pad(minutes))
			.replace('{seconds}', pad(seconds));
	}

	if (minutes > 0) {
		return t.core.text.countdown_minutes
			.replace('{minutes}', String(minutes))
			.replace('{seconds}', pad(seconds));
	}

	return t.core.text.countdown_seconds.replace('{seconds}', String(seconds));
};
