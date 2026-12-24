<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal } from '$lib/types/deal';
	import { expiryPolicyApplies, expiryPolicyCopy, expiryPolicyName } from '$lib/utils/deal.utils';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		deal: Deal;
	}

	let { deal }: Props = $props();

	let policy = $derived(expiryPolicyCopy(expiryPolicyName(deal.expiry_policy), $i18n));
	let awaitingSince = $derived.by(() => {
		const ns = fromNullable(deal.awaiting_arbitrators_since_ns);

		return ns === undefined ? undefined : nsToDate(ns);
	});
</script>

{#if awaitingSince !== undefined}
	<div
		class="border-warning bg-warning/10 text-default motion-safe:animate-pop flex flex-col gap-2 rounded-xl border px-4 py-3"
		role="status"
	>
		<h2 class="text-body1 font-bold">{$i18n.expiry_policy.awaiting_title}</h2>
		<p class="text-body2">{$i18n.expiry_policy.awaiting_description}</p>
		<dl class="flex items-baseline justify-between">
			<dt class="text-body2 text-muted">{$i18n.expiry_policy.awaiting_since}</dt>
			<dd class="text-body2">
				<time datetime={awaitingSince.toISOString()}>{awaitingSince.toLocaleString()}</time>
			</dd>
		</dl>
	</div>
{/if}

{#if expiryPolicyApplies(deal, $clockStore)}
	<div class="border-border-soft bg-bg-elevated flex flex-col gap-2 rounded-xl border p-4">
		<dl class="flex items-baseline justify-between gap-3">
			<dt class="text-body2 text-muted">{$i18n.expiry_policy.label}</dt>
			<dd class="text-body2 text-default text-right font-semibold">{policy.title}</dd>
		</dl>
		<p class="text-body2 text-muted">{policy.description}</p>
	</div>
{/if}
