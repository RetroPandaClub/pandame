import { ArbitratorStatuses } from '$lib/enums/arbitrator';
import en from '$lib/i18n/en.json';
import { arbitratorStatusCopy } from '$lib/utils/arbitrator.utils';
import { describe, expect, it } from 'vitest';

describe('arbitrator.utils: arbitratorStatusCopy', () => {
	it('should have words for every status of an arbitrator', () => {
		const t: I18n = { lang: 'en', ...en };

		expect(Object.values(ArbitratorStatuses).map((name) => arbitratorStatusCopy(name, t))).toEqual([
			en.arbitrator.status_active,
			en.arbitrator.status_suspended,
			en.arbitrator.status_deregistered
		]);
	});
});
