<script lang="ts">
	import type { Snippet } from 'svelte';

	type LabelFamily = 'sans' | 'serif-ui';

	interface Props {
		label: string;
		htmlFor: string;
		hint?: string;
		error?: string;
		required?: boolean;
		/**
		 * Two label faces, both at 16 / 19 px and `tracking-[-0.32px]`:
		 *   - `sans`     (Poppins Medium): broader copy / section labels.
		 *   - `serif-ui` (Inter Medium):   dense numeric / summary copy.
		 * Defaults to `sans`.
		 */
		labelFamily?: LabelFamily;
		/** Receives the id to put in the control's `aria-describedby`. */
		children: Snippet<[string | undefined]>;
	}

	let {
		label,
		htmlFor,
		hint,
		error,
		required = false,
		labelFamily = 'sans',
		children
	}: Props = $props();

	let describedBy = $derived(
		error !== undefined && error.length > 0
			? `${htmlFor}-error`
			: hint !== undefined && hint.length > 0
				? `${htmlFor}-hint`
				: undefined
	);

	const LABEL_FAMILY: Record<LabelFamily, string> = {
		sans: 'font-sans font-medium',
		'serif-ui': 'font-serif-ui font-medium'
	};
</script>

<!-- The label holds only its text, so the hint is not read as part of the
     name. The control gets the id of the hint or error from the snippet:
     `aria-describedby` works only on the control itself. -->
<div class="flex flex-col gap-[8px]">
	<label
		class="text-default text-label tracking-[-0.32px] {LABEL_FAMILY[labelFamily]}"
		for={htmlFor}
	>
		{label}
		{#if required}
			<span aria-hidden="true" class="text-danger">*</span>
		{/if}
	</label>

	{@render children(describedBy)}

	{#if error !== undefined && error.length > 0}
		<small id="{htmlFor}-error" class="text-body2 text-danger">{error}</small>
	{:else if hint !== undefined && hint.length > 0}
		<small id="{htmlFor}-hint" class="text-body2 text-muted">{hint}</small>
	{/if}
</div>
