<script lang="ts">
	import Avatar from '$lib/components/Avatar.svelte';
	import AvatarUploadSheet from '$lib/components/AvatarUploadSheet.svelte';
	import PlusIcon from '$lib/components/icons/PlusIcon.svelte';
	import { profileDisplayName } from '$lib/derived/profile.derived';
	import { userPrincipalShort, userPrincipalText } from '$lib/derived/user.derived';
	import { updateProfile } from '$lib/services/profile.services';
	import { i18n } from '$lib/stores/i18n.store';
	import { profileStore } from '$lib/stores/profile.store';
	import { defaultAvatarUrlForPrincipal } from '$lib/utils/avatar.utils';
	import { AvatarPipelineError, fileToAvatarDataUrl } from '$lib/utils/image.utils';

	let sheetOpen = $state(false);
	let saving = $state(false);
	let error: string | undefined = $state(undefined);

	let label = $derived($profileDisplayName || $userPrincipalShort);

	const errorCopy = (err: unknown): string => {
		if (!(err instanceof AvatarPipelineError)) {
			return $i18n.profile.edit_save_error;
		}

		return err.reason === 'too-large'
			? $i18n.profile.avatar_too_large
			: $i18n.profile.avatar_invalid;
	};

	const save = async (avatarUrl: () => string | Promise<string>) => {
		saving = true;
		error = undefined;

		try {
			await updateProfile({ avatar_url: await avatarUrl() });
		} catch (err) {
			error = errorCopy(err);
			console.error('Failed to set avatar:', err);
		} finally {
			saving = false;
			// Closed after a failure too: the sheet would cover the error.
			sheetOpen = false;
		}
	};

	const useDefault = () => {
		const principal = $userPrincipalText;

		if (principal !== undefined) {
			save(() => defaultAvatarUrlForPrincipal(principal));
		}
	};
</script>

<!-- Straddles the seam between the BrandHeader and the Sheet that holds it. -->
<div class="absolute -top-[60px] left-1/2 -translate-x-1/2">
	<div class="relative">
		<Avatar size="xl" src={$profileStore?.avatar_url} alt={label} fallback={label} />
		<button
			type="button"
			class="bg-primary-stroke text-default-inverse shadow-deal-card press-spring absolute right-[6px] bottom-[6px] flex h-[30px] w-[30px] items-center justify-center rounded-full disabled:opacity-40"
			aria-label={$i18n.profile.add_avatar_aria}
			disabled={saving}
			onclick={() => (sheetOpen = true)}
		>
			<span class="flex h-[15px] w-[15px] items-center"><PlusIcon /></span>
		</button>
	</div>
</div>

{#if error !== undefined}
	<p class="text-danger text-body2 text-center" role="alert">{error}</p>
{/if}

<AvatarUploadSheet
	open={sheetOpen}
	busy={saving}
	onclose={() => (sheetOpen = false)}
	onpicked={(file) => save(() => fileToAvatarDataUrl(file))}
	onpickeddefault={useDefault}
/>
