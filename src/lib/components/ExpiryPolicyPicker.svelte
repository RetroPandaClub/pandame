<script lang="ts">
	import RadioCardGroup from '$lib/components/RadioCardGroup.svelte';
	import {
		EXPIRY_POLICIES,
		EXPIRY_POLICY_DEFAULT,
		type ExpiryPolicyName
	} from '$lib/enums/expiry-policy';
	import { i18n } from '$lib/stores/i18n.store';
	import { expiryPolicyCopy } from '$lib/utils/deal.utils';

	interface Props {
		value: ExpiryPolicyName;
		disabled?: boolean;
	}

	let { value = $bindable(EXPIRY_POLICY_DEFAULT), disabled = false }: Props = $props();

	let options = $derived(EXPIRY_POLICIES.map((id) => ({ id, ...expiryPolicyCopy(id, $i18n) })));
</script>

<div class="flex flex-col gap-[12px]">
	<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
		{$i18n.expiry_policy.label}
	</span>
	<RadioCardGroup
		{options}
		{value}
		ariaLabel={$i18n.expiry_policy.aria_label}
		onchange={(next) => (value = next)}
		{disabled}
	/>
	<small class="text-muted text-body2">{$i18n.expiry_policy.create_hint}</small>
</div>
