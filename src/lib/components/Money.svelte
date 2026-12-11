<script lang="ts">
	import { settlementToken } from '$lib/derived/tokens.derived';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Token } from '$lib/types/token';
	import { formatTokenAmount } from '$lib/utils/format.utils';

	interface Props {
		amount: bigint;
		token?: Token;
		signed?: boolean;
		colorize?: boolean;
		size?: 'sm' | 'md' | 'lg';
		ariaLabel?: string;
	}

	let { amount, token, signed = false, colorize = false, size = 'md', ariaLabel }: Props = $props();

	const SIZE = {
		sm: 'text-body2',
		md: 'text-body1',
		lg: 'text-h6'
	};

	// The settlement token by default; a placeholder until its ledger answers.
	let shownToken = $derived(token ?? $settlementToken);
	let formatted = $derived(
		shownToken === undefined ? $i18n.deals.row.none : formatTokenAmount(amount, shownToken)
	);
	let withSign = $derived.by(() => {
		// No sign on the placeholder: "+-" would read as an amount.
		if (!signed || shownToken === undefined) {
			return formatted;
		}

		if (amount > 0n) {
			return `+${formatted}`;
		}

		return formatted;
	});

	let colorClass = $derived.by(() => {
		if (!colorize) {
			return '';
		}

		if (amount > 0n) {
			return 'text-success';
		}

		if (amount < 0n) {
			return 'text-danger';
		}

		return 'text-muted';
	});
</script>

<span
	class="font-mono font-bold tabular-nums {SIZE[size]} {colorClass}"
	aria-label={ariaLabel ?? withSign}
>
	{withSign}
</span>
