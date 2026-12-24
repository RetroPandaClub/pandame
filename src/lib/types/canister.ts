import type { CanisterOptions } from '@dfinity/utils';
import type { PrincipalTextSchema } from '@dfinity/zod-schemas';
import type { Principal } from '@icp-sdk/core/principal';
import type * as z from 'zod';

export type CanisterIdText = z.infer<typeof PrincipalTextSchema>;

export interface CreateCanisterOptions<T> extends Omit<CanisterOptions<T>, 'canisterId'> {
	canisterId: Principal;
}
