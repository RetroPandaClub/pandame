// Mirror of the canister's `ExpiryPolicy` Candid variant.
export const ExpiryPolicies = {
	ReleaseToRecipient: 'ReleaseToRecipient',
	RefundToPayer: 'RefundToPayer',
	OpenDispute: 'OpenDispute'
} as const;

export type ExpiryPolicyName = (typeof ExpiryPolicies)[keyof typeof ExpiryPolicies];

// The canister's own default, so a creator who changes nothing gets what silence meant before.
export const EXPIRY_POLICY_DEFAULT: ExpiryPolicyName = ExpiryPolicies.ReleaseToRecipient;

// Display order on the create-deal page.
export const EXPIRY_POLICIES: readonly ExpiryPolicyName[] = [
	ExpiryPolicies.ReleaseToRecipient,
	ExpiryPolicies.RefundToPayer,
	ExpiryPolicies.OpenDispute
];
