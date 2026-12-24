<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import VotePicker from '$lib/components/VotePicker.svelte';
	import type { VoteName } from '$lib/enums/dispute';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Vote } from '$lib/types/dispute';
	import { voteFromName, voteName } from '$lib/utils/dispute.utils';

	interface Props {
		/** The vote already cast, in this round or an earlier one, which another one replaces. */
		current: Vote | undefined;
		progress: boolean;
		onvote: (vote: Vote) => void;
	}

	let { current, progress, onvote }: Props = $props();

	let choice: VoteName | undefined = $state(undefined);

	const submit = () => {
		if (choice !== undefined) {
			onvote(voteFromName(choice));
		}
	};
</script>

<div class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-md border p-4">
	<h2 class="text-body1 text-default font-bold">{$i18n.dispute.vote_title}</h2>
	<p class="text-body2 text-muted">{$i18n.dispute.vote_description}</p>

	{#if current !== undefined}
		<p class="text-body2 text-default">
			{$i18n.dispute.vote_current_label}
			<strong>{voteName(current)}</strong>
		</p>
	{/if}

	<VotePicker bind:value={choice} ariaLabel={$i18n.dispute.vote_picker_aria} />

	<Button onclick={submit} disabled={progress || choice === undefined}>
		{current === undefined ? $i18n.dispute.vote_cast_cta : $i18n.dispute.vote_change_cta}
	</Button>
</div>
