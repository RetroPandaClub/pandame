<script lang="ts">
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import ChatBubble from '$lib/components/ChatBubble.svelte';
	import ChatChoiceRow from '$lib/components/ChatChoiceRow.svelte';
	import InfoLink from '$lib/components/InfoLink.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import UserPrincipalBadge from '$lib/components/UserPrincipalBadge.svelte';
	import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';
	import {
		HISTORY_ROUTE,
		NEW_DEAL_MODE_ROUTE,
		TRANSACTIONS_TAB_ROUTE
	} from '$lib/constants/routes.constants';
	import { DealModes, type DealMode } from '$lib/enums/deal-mode';
	import { TransactionsTabs } from '$lib/enums/transactions-tab';
	import { i18n } from '$lib/stores/i18n.store';
	import { userStore } from '$lib/stores/user.store';

	// The first answer opens one of the two branches of the chat.
	type Branch = 'create' | 'see-deals';

	let branch: Branch | undefined = $state(undefined);
	let mode: DealMode | undefined = $state(undefined);

	// Header chip text mirrors the chatbot's current branch:
	// "Hello!" → "New Deal" once the user commits to the create flow,
	// → "See Deal" once they pick the see-deals branch.
	let headerChip = $derived.by(() => {
		if (branch === 'create') {
			return $i18n.home.chip_new_deal;
		}
		if (branch === 'see-deals') {
			return $i18n.home.chip_see_deal;
		}
		return $i18n.home.chip_hello;
	});
</script>

<!-- `undefined` until the session is restored: showing the welcome screen then
     would flash it at a user who is signed in. -->
{#if $userStore === null}
	<WelcomeScreen />
{:else if $userStore !== undefined}
	<BrandHeader title={$i18n.home.title}>
		{#snippet trailing()}
			<UserPrincipalBadge />
		{/snippet}

		<span
			class="text-default-inverse border-shape-primary/67 flex h-[36px] items-center justify-center rounded-[55px] border bg-transparent px-[24px] font-sans text-[16px] leading-[24px] font-normal"
		>
			{headerChip}
		</span>
	</BrandHeader>

	<Sheet paddingClass="px-[19px] pt-[28px] pb-[24px]" class="gap-[20px]">
		<ChatBubble side="bot">
			<span>
				{$i18n.home.bot_greeting_prefix}<span class="font-medium">
					{$i18n.home.bot_greeting_brand}
				</span>{$i18n.home.bot_greeting_suffix}
			</span>
		</ChatBubble>

		<ChatChoiceRow
			choices={[
				{
					id: 'create',
					label: $i18n.home.choice_create,
					pressed: branch === 'create',
					onclick: () => (branch = 'create')
				},
				{
					id: 'history',
					label: $i18n.home.choice_history,
					pressed: branch === 'see-deals',
					onclick: () => (branch = 'see-deals')
				}
			]}
		/>

		{#if branch === 'see-deals'}
			<ChatBubble side="bot">
				{$i18n.home.bot_see_deal_filter}
			</ChatBubble>

			<!--
        Four pills wrap onto two rows on a 375 px frame in a 2 × 2
        layout.
      -->
			<ChatChoiceRow
				wrap
				choices={[
					{
						id: 'see-pending',
						label: $i18n.home.choice_see_pending,
						href: TRANSACTIONS_TAB_ROUTE(TransactionsTabs.Pending)
					},
					{
						id: 'see-active',
						label: $i18n.home.choice_see_active,
						href: TRANSACTIONS_TAB_ROUTE(TransactionsTabs.Active)
					},
					{
						id: 'see-disputed',
						label: $i18n.home.choice_see_disputed,
						href: TRANSACTIONS_TAB_ROUTE(TransactionsTabs.Disputed)
					},
					{
						id: 'see-history',
						label: $i18n.home.choice_see_history,
						href: HISTORY_ROUTE
					}
				]}
			/>
		{/if}

		{#if branch === 'create'}
			<ChatBubble side="bot">
				{$i18n.home.bot_pay_or_receive}
			</ChatBubble>

			<ChatChoiceRow
				choices={[
					{
						id: 'pay',
						label: $i18n.home.choice_pay,
						pressed: mode === DealModes.Pay,
						onclick: () => (mode = DealModes.Pay)
					},
					{
						id: 'receive',
						label: $i18n.home.choice_receive,
						pressed: mode === DealModes.Receive,
						onclick: () => (mode = DealModes.Receive)
					}
				]}
			/>
		{/if}

		{#if branch === 'create' && mode !== undefined}
			<ChatBubble side="bot">
				{$i18n.home.bot_wizard_or_expert}
			</ChatBubble>

			<ChatChoiceRow
				choices={[
					{
						id: 'guided',
						label: $i18n.home.choice_guided,
						href: NEW_DEAL_MODE_ROUTE(mode)
					},
					{
						id: 'expert',
						label: $i18n.home.choice_expert,
						href: `${NEW_DEAL_MODE_ROUTE(mode)}&mode=expert`
					}
				]}
			/>
		{/if}

		<div class="mt-auto pt-[20px]">
			<InfoLink label={$i18n.home.help_label} href="https://github.com/AntonioVentilii/escrow" />
		</div>
	</Sheet>

	<AppBottomNav />
{/if}
