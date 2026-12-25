import { DEAL_NOTE_MAX_BYTES, DEAL_TITLE_MAX_BYTES } from '$lib/constants/deal.constants';
import { newDealIssues } from '$lib/utils/new-deal.utils';
import { parsePrincipal } from '$lib/utils/parse.utils';
import { describe, expect, it } from 'vitest';

const ME = 'ryjl3-tyaaa-aaaaa-aaaba-cai';
const OTHER = 'mxzaz-hqaaa-aaaar-qaada-cai';
const ANONYMOUS = '2vxsx-fae';

describe('new-deal.utils', () => {
	describe('newDealIssues', () => {
		const issues = ({ wallet = OTHER, title = '', agreement = '' } = {}) =>
			newDealIssues({
				counterpartyText: wallet,
				counterparty: parsePrincipal(wallet),
				self: ME,
				title,
				agreement
			});

		const NONE = { counterparty: undefined, title: undefined, agreement: undefined };

		it('should accept a deal with someone else, and a tip without a wallet', () => {
			expect(issues()).toEqual(NONE);
			expect(issues({ wallet: ' ' })).toEqual(NONE);
		});

		it('should refuse a wallet that is not one, that is nobody, and the own one', () => {
			expect(issues({ wallet: 'nope' }).counterparty).toBe('invalid');
			expect(issues({ wallet: ANONYMOUS }).counterparty).toBe('invalid');
			expect(issues({ wallet: ME }).counterparty).toBe('self');
		});

		it('should refuse the texts the escrow has no room for', () => {
			expect(issues({ title: 'x'.repeat(DEAL_TITLE_MAX_BYTES) }).title).toBeUndefined();
			expect(issues({ title: 'x'.repeat(DEAL_TITLE_MAX_BYTES + 1) }).title).toBe('too-long');
			expect(issues({ agreement: 'x'.repeat(DEAL_NOTE_MAX_BYTES) }).agreement).toBeUndefined();
			expect(issues({ agreement: 'x'.repeat(DEAL_NOTE_MAX_BYTES + 1) }).agreement).toBe('too-long');
		});
	});
});
