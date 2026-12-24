<script lang="ts">
	import { goto } from '$app/navigation';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import ProfileFieldRow from '$lib/components/ProfileFieldRow.svelte';
	import ProfilePhoto from '$lib/components/ProfilePhoto.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { ensureProfile, updateProfile } from '$lib/services/profile.services';
	import { i18n } from '$lib/stores/i18n.store';
	import { profileStore } from '$lib/stores/profile.store';

	let principalText = $derived($userPrincipalText);
	let saveError: string | undefined = $state(undefined);

	let profile = $derived($profileStore);

	let username = $state('');
	let name = $state('');
	let surname = $state('');

	$effect(() => {
		const text = principalText;
		if (text === undefined || text.length === 0) {
			profileStore.reset();
			return;
		}
		(async () => {
			try {
				const loaded = await ensureProfile(text);
				profileStore.set(loaded);
			} catch (err) {
				console.error('Failed to ensure profile:', err);
			}
		})();
	});

	$effect(() => {
		if (profile === undefined) {
			return;
		}
		username = profile.username;
		name = profile.name;
		surname = profile.surname;
	});

	const save = async (changes: Parameters<typeof updateProfile>[0]) => {
		saveError = undefined;

		try {
			await updateProfile(changes);
		} catch (err) {
			console.error('Failed to save profile:', err);
			saveError = $i18n.profile.edit_save_error;
		}
	};
</script>

<svelte:head>
	<title>{$i18n.profile.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.profile.section_edit} tone="success">
	{#snippet leading()}
		<BrandHeaderBackButton onclick={() => goto('/profile')} />
	{/snippet}

	{#snippet trailing()}
		<UserPrincipalBadge />
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-[25px] pt-[80px] pb-[120px]" class="gap-[18px]">
	<ProfilePhoto />

	<div class="flex flex-col gap-[22px]">
		<ProfileFieldRow
			id="profile-username"
			label={$i18n.profile.username_label}
			placeholder={$i18n.profile.username_placeholder}
			bind:value={username}
			onsave={(next) => save({ username: next })}
		/>
		<ProfileFieldRow
			id="profile-name"
			label={$i18n.profile.name_label}
			placeholder={$i18n.profile.name_placeholder}
			bind:value={name}
			onsave={(next) => save({ name: next })}
		/>
		<ProfileFieldRow
			id="profile-surname"
			label={$i18n.profile.surname_label}
			placeholder={$i18n.profile.surname_placeholder}
			bind:value={surname}
			onsave={(next) => save({ surname: next })}
		/>
		<ProfileFieldRow
			id="profile-reliability"
			label={$i18n.profile.reliability_label}
			value={$i18n.profile.reliability_yes}
			editable={false}
		/>
		<ProfileFieldRow
			id="profile-weight"
			label={$i18n.profile.weight_label}
			value="3"
			editable={false}
		/>
	</div>

	{#if saveError !== undefined}
		<p class="text-danger text-body2" role="alert">{saveError}</p>
	{/if}
</Sheet>

<AppBottomNav />
