<script lang="ts">
	import { DAY_IN_MS, HOUR_IN_MS, MINUTE_IN_MS } from '$lib/constants/app.constants';
	import { clockStore } from '$lib/stores/clock.store';
	import { i18n } from '$lib/stores/i18n.store';
	import { formatCountdown, nsToDate } from '$lib/utils/format.utils';

	interface Props {
		expiresAtNs: bigint;
		expiredLabel?: string;
	}

	let { expiresAtNs, expiredLabel }: Props = $props();

	let target = $derived(nsToDate(expiresAtNs).getTime());
	let remainingMs = $derived(Math.max(0, target - nsToDate($clockStore).getTime()));
	let expired = $derived(remainingMs === 0);

	// Urgency tiers (right-open intervals): >1d default, ≤1d orange,
	// ≤1h red, ≤10m red + pulse. `motion-safe:` so users with reduced
	// motion still get the colour cue without the animation.
	const TEN_MINUTES_MS = 10 * MINUTE_IN_MS;

	let toneClass = $derived.by(() => {
		if (expired) {
			return 'text-danger';
		}
		if (remainingMs < TEN_MINUTES_MS) {
			return 'text-danger motion-safe:animate-pulse';
		}
		if (remainingMs < HOUR_IN_MS) {
			return 'text-danger';
		}
		if (remainingMs < DAY_IN_MS) {
			return 'text-warning';
		}
		return 'text-default';
	});
</script>

<time datetime={new Date(target).toISOString()} class="font-mono tabular-nums {toneClass}">
	{#if expired}
		{expiredLabel ?? $i18n.core.text.ended}
	{:else}
		{formatCountdown(remainingMs, $i18n)}
	{/if}
</time>
