import { isNullish } from '@dfinity/utils';
import { Principal } from '@icp-sdk/core/principal';

// `undefined` for anything that is not a principal, so a form or a route can
// say so instead of crashing.
export const parsePrincipal = (text: string | undefined): Principal | undefined => {
	const trimmed = text?.trim();

	if (isNullish(trimmed) || trimmed.length === 0) {
		return undefined;
	}

	try {
		return Principal.fromText(trimmed);
	} catch {
		return undefined;
	}
};

// Only plain digits: `BigInt` also takes `''`, `-1` and `0x10`, which are no deal's id.
export const parseDealId = (text: string | undefined): bigint | undefined =>
	text !== undefined && /^\d+$/.test(text) ? BigInt(text) : undefined;
