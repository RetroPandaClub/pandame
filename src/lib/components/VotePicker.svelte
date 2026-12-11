<script lang="ts">
	import RadioCardGroup from '$lib/components/RadioCardGroup.svelte';
	import { Votes, type VoteName } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';

	interface Props {
		value: VoteName | undefined;
		onchange?: (next: VoteName) => void;
		/**
		 * The `withdraw_dispute` boundary rejects `Abstain` proposals
		 * (parties must agree on a verdict, not on "no opinion").
		 * Hide it from the picker when the picker drives a withdraw flow.
		 */
		excludeAbstain?: boolean;
		ariaLabel?: string;
		disabled?: boolean;
	}

	let {
		value = $bindable(undefined),
		onchange = () => {},
		excludeAbstain = false,
		ariaLabel = 'Vote choice',
		disabled = false
	}: Props = $props();

	interface Option {
		id: VoteName;
		title: string;
		description: string;
	}

	let options = $derived.by((): Option[] => {
		const all: Option[] = [
			{
				id: Votes.ConcludedCorrectly,
				title: $i18n.dispute.vote_cc_title,
				description: $i18n.dispute.vote_cc_description
			},
			{
				id: Votes.IncorrectlyConcluded,
				title: $i18n.dispute.vote_ic_title,
				description: $i18n.dispute.vote_ic_description
			},
			{
				id: Votes.Abstain,
				title: $i18n.dispute.vote_abstain_title,
				description: $i18n.dispute.vote_abstain_description
			}
		];

		return excludeAbstain ? all.filter((o) => o.id !== Votes.Abstain) : all;
	});
</script>

<RadioCardGroup bind:value {options} {ariaLabel} {onchange} {disabled} />
