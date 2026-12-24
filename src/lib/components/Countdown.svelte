<script lang="ts">
	import { DAY_IN_MS, HOUR_IN_MS, MINUTE_IN_MS, SECOND_IN_MS } from '$lib/constants/app.constants';
	import { i18n } from '$lib/stores/i18n.store';
	import { nsToDate } from '$lib/utils/format.utils';

	interface Props {
		expiresAtNs: bigint;
		expiredLabel?: string;
		updateMs?: number;
	}

	let { expiresAtNs, expiredLabel, updateMs = SECOND_IN_MS }: Props = $props();

	let nowMs = $state(Date.now());

	$effect(() => {
		const id = window.setInterval(() => {
			nowMs = Date.now();
		}, updateMs);

		return () => window.clearInterval(id);
	});

	let target = $derived(nsToDate(expiresAtNs).getTime());
	let remainingMs = $derived(Math.max(0, target - nowMs));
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

	let display = $derived.by(() => {
		const days = Math.floor(remainingMs / DAY_IN_MS);
		const h = Math.floor((remainingMs % DAY_IN_MS) / HOUR_IN_MS);
		const m = Math.floor((remainingMs % HOUR_IN_MS) / MINUTE_IN_MS);
		const s = Math.floor((remainingMs % MINUTE_IN_MS) / SECOND_IN_MS);

		const pad = (n: number) => n.toString().padStart(2, '0');

		if (days > 0) {
			return `${days}d ${pad(h)}h ${pad(m)}m`;
		}

		if (h > 0) {
			return `${h}h ${pad(m)}m ${pad(s)}s`;
		}

		if (m > 0) {
			return `${m}m ${pad(s)}s`;
		}

		return `${s}s`;
	});
</script>

<time datetime={new Date(target).toISOString()} class="font-mono tabular-nums {toneClass}">
	{#if expired}
		{expiredLabel ?? $i18n.core.text.ended}
	{:else}
		{display}
	{/if}
</time>
