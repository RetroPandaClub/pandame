<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		htmlFor: string;
		hint?: string;
		children: Snippet;
	}

	let { label, htmlFor, hint, children }: Props = $props();
</script>

<!-- The hint is wired via `aria-describedby` so the caller can
     drop any input primitive into the slot. -->
<label class="flex flex-col gap-[8px]" for={htmlFor}>
	<span class="text-default text-label font-sans font-medium tracking-[-0.32px]">
		{label}
	</span>

	<div aria-describedby={hint === undefined ? undefined : `${htmlFor}-hint`}>
		{@render children()}
	</div>

	{#if hint !== undefined}
		<small id="{htmlFor}-hint" class="text-body2 text-muted">{hint}</small>
	{/if}
</label>
