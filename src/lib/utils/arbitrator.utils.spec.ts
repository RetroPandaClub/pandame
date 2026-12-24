import { ArbitratorStatuses } from '$lib/enums/arbitrator';
import { arbitratorScore, arbitratorStatus, statusFromName } from '$lib/utils/arbitrator.utils';
import { describe, expect, it } from 'vitest';

describe('arbitrator.utils', () => {
	it.each(Object.values(ArbitratorStatuses))('should read back the status %s it writes', (name) => {
		expect(arbitratorStatus({ status: statusFromName(name) })).toBe(name);
	});

	it('should tell a score of zero from no score yet', () => {
		expect(arbitratorScore({ score: [0] })).toBe(0);
		expect(arbitratorScore({ score: [] })).toBeUndefined();
	});
});
