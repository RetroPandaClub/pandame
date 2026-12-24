<script lang="ts">
	import { fromNullable } from '@dfinity/utils';
	import { Principal } from '@icp-sdk/core/principal';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AppBottomNav from '$lib/components/AppBottomNav.svelte';
	import AuthGuard from '$lib/components/AuthGuard.svelte';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import BrandHeader from '$lib/components/BrandHeader.svelte';
	import BrandHeaderBackButton from '$lib/components/BrandHeaderBackButton.svelte';
	import Button from '$lib/components/Button.svelte';
	import DisputeOutcomeCard from '$lib/components/DisputeOutcomeCard.svelte';
	import DisputePanelCard from '$lib/components/DisputePanelCard.svelte';
	import DisputePhaseBadge from '$lib/components/DisputePhaseBadge.svelte';
	import DisputeSummaryCard from '$lib/components/DisputeSummaryCard.svelte';
	import DisputeVoteCard from '$lib/components/DisputeVoteCard.svelte';
	import DisputeWithdrawCard from '$lib/components/DisputeWithdrawCard.svelte';
	import EvidenceForm from '$lib/components/EvidenceForm.svelte';
	import EvidenceList from '$lib/components/EvidenceList.svelte';
	import Sheet from '$lib/components/Sheet.svelte';
	import { userPrincipalText } from '$lib/derived/user.derived';
	import { DisputePhases, type VoteName } from '$lib/enums/dispute';
	import { getDeal } from '$lib/services/deal.services';
	import {
		castVote,
		finalizeDispute,
		getDispute,
		openDispute,
		submitEvidence,
		withdrawDispute
	} from '$lib/services/dispute.services';
	import { clockStore } from '$lib/stores/clock.store';
	import { dealsStore } from '$lib/stores/deals.store';
	import { disputesStore } from '$lib/stores/disputes.store';
	import { i18n } from '$lib/stores/i18n.store';
	import type { Deal, DealSide } from '$lib/types/deal';
	import type { Dispute, Vote } from '$lib/types/dispute';
	import { sideOf } from '$lib/utils/deal.utils';
	import {
		disputePhase,
		isEvidenceOpen,
		isFinalizable,
		isOnPanel,
		isVotingOpen,
		myVote,
		voteFromName
	} from '$lib/utils/dispute.utils';
	import { parseSha256 } from '$lib/utils/hash.utils';

	let dealId = $derived(parseDealId(page.params.deal_id ?? ''));

	let deal: Deal | undefined = $state(undefined);
	let dispute: Dispute | undefined = $state(undefined);
	let loading = $state(false);
	let progress = $state(false);
	let error: string | undefined = $state(undefined);

	let evidenceNote = $state('');
	let evidenceUrl = $state('');
	let evidenceHash = $state('');
	let withdrawProposal: VoteName | undefined = $state(undefined);

	let principal = $derived(parsePrincipal($userPrincipalText));
	let mySide: DealSide = $derived(deal !== undefined ? sideOf(deal, principal) : 'unknown');
	let phase = $derived(dispute === undefined ? undefined : disputePhase(dispute));
	let onPanel = $derived(dispute !== undefined && isOnPanel(dispute, principal));

	let evidenceOpen = $derived(dispute !== undefined && isEvidenceOpen(dispute, $clockStore));

	const reload = async () => {
		if (dealId === undefined) {
			error = $i18n.dispute.deal_not_found;
			return;
		}

		loading = true;
		error = undefined;

		try {
			const fetched = await getDeal({ dealId });
			deal = fetched;
			dealsStore.upsert(fetched);

			const id = fromNullable(fetched.dispute);
			if (id !== undefined) {
				const d = await getDispute({ disputeId: id });
				dispute = d;
				disputesStore.upsert(d);
			} else {
				dispute = undefined;
			}
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
			console.error('load dispute failed:', err);
		} finally {
			loading = false;
		}
	};

	$effect(() => {
		reload();
	});

	// Some dispute actions mutate the parent deal (e.g. `open_dispute`
	// flips `Funded` → `Disputed`); refresh local `deal` so the page
	// reflects it.
	const wrap = async (op: string, action: () => Promise<Dispute>) => {
		progress = true;
		error = undefined;

		try {
			dispute = await action();

			if (dealId !== undefined) {
				deal = await getDeal({ dealId });
			}
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
			console.error(`${op} failed:`, err);
		} finally {
			progress = false;
		}
	};

	const onOpenDispute = () => {
		if (dealId === undefined) {
			return;
		}
		const id = dealId;
		wrap('openDispute', () => openDispute({ dealId: id }));
	};

	const onSubmitEvidence = () => {
		if (dispute === undefined) {
			return;
		}
		const note = evidenceNote.trim();
		const url = evidenceUrl.trim();
		const hashHex = evidenceHash.trim();

		if (note.length === 0 && url.length === 0) {
			error = $i18n.dispute.evidence_required;
			return;
		}
		if (url.length > 0 && hashHex.length === 0) {
			error = $i18n.dispute.evidence_hash_required;
			return;
		}

		const hashBytes = hashHex.length === 0 ? undefined : parseSha256(hashHex);
		if (hashHex.length > 0 && hashBytes === undefined) {
			error = $i18n.dispute.evidence_hash_invalid;
			return;
		}

		const id = dispute.id;
		wrap('submitEvidence', () =>
			submitEvidence({
				disputeId: id,
				note: note.length === 0 ? undefined : note,
				artefactUrl: url.length === 0 ? undefined : url,
				artefactSha256: hashBytes
			})
		).then(() => {
			evidenceNote = '';
			evidenceUrl = '';
			evidenceHash = '';
		});
	};

	const onWithdraw = () => {
		if (dispute === undefined || withdrawProposal === undefined) {
			return;
		}
		const id = dispute.id;
		const proposal = voteFromName(withdrawProposal);
		wrap('withdrawDispute', () => withdrawDispute({ disputeId: id, proposal }));
	};

	const onRetractWithdraw = () => {
		if (dispute === undefined) {
			return;
		}
		const id = dispute.id;
		wrap('withdrawDispute', () => withdrawDispute({ disputeId: id, proposal: undefined })).then(
			() => {
				withdrawProposal = undefined;
			}
		);
	};

	const onCastVote = (vote: Vote) => {
		if (dispute === undefined) {
			return;
		}
		const id = dispute.id;
		wrap('castVote', () => castVote({ disputeId: id, vote }));
	};

	const onFinalize = () => {
		if (dispute === undefined) {
			return;
		}
		const id = dispute.id;
		wrap('finalizeDispute', () => finalizeDispute({ disputeId: id }));
	};

	const back = () => goto(`/deals/${dealId ?? ''}`);

	function parseDealId(text: string): bigint | undefined {
		try {
			return BigInt(text);
		} catch {
			return undefined;
		}
	}

	function parsePrincipal(text: string | undefined): Principal | undefined {
		if (text === undefined || text.length === 0) {
			return undefined;
		}
		try {
			return Principal.fromText(text);
		} catch {
			return undefined;
		}
	}

	let outcome = $derived(dispute === undefined ? undefined : fromNullable(dispute.outcome));
</script>

<svelte:head>
	<title>{$i18n.dispute.title} · {$i18n.layout.title}</title>
</svelte:head>

<AuthGuard />

<BrandHeader title={$i18n.dispute.title}>
	{#snippet leading()}
		<BrandHeaderBackButton ariaLabel={$i18n.dispute.cancel_cta} onclick={back} />
	{/snippet}

	{#snippet trailing()}
		{#if dispute !== undefined && phase !== undefined}
			<DisputePhaseBadge {phase} />
		{/if}
	{/snippet}
</BrandHeader>

<Sheet paddingClass="px-6 pt-6 pb-28" class="gap-5">
	{#if loading && deal === undefined}
		<p class="text-body2 text-muted" aria-live="polite">{$i18n.dispute.loading}</p>
	{:else if deal === undefined}
		<p class="border-danger bg-danger/10 text-body2 text-danger rounded-md border p-3" role="alert">
			{error ?? $i18n.dispute.deal_not_found}
		</p>
	{:else if dispute === undefined}
		<!-- No dispute attached yet: open-dispute CTA. -->
		<p class="text-body1 text-default">{$i18n.dispute.intro}</p>

		<div class="border-warning/40 bg-warning/10 flex flex-col gap-2 rounded-md border p-4">
			<h2 class="text-body1 text-default font-bold">{$i18n.dispute.open_warning_title}</h2>
			<p class="text-body2 text-default">{$i18n.dispute.open_warning_body}</p>
		</div>

		<div class="mt-auto flex gap-3">
			<Button variant="ghost" fullWidth onclick={back}>{$i18n.dispute.cancel_cta}</Button>
			<Button fullWidth onclick={onOpenDispute} disabled={progress}>
				{$i18n.dispute.open_cta}
			</Button>
		</div>
	{:else}
		<DisputeSummaryCard {dispute} {deal} />

		{#if phase === DisputePhases.Resolved && outcome !== undefined}
			<DisputeOutcomeCard {outcome} />
		{/if}

		{#if mySide !== 'unknown' && evidenceOpen}
			<DisputeWithdrawCard
				{dispute}
				side={mySide}
				bind:proposal={withdrawProposal}
				{progress}
				onpropose={onWithdraw}
				onretract={onRetractWithdraw}
			/>
		{/if}

		{#if onPanel && isVotingOpen(dispute, $clockStore)}
			<DisputeVoteCard current={myVote(dispute, principal)} {progress} onvote={onCastVote} />
		{/if}

		<!-- ── Finalize (anyone, after voting deadline) ──────────────────── -->
		{#if isFinalizable(dispute, $clockStore)}
			<div class="border-border-soft bg-bg-elevated flex flex-col gap-3 rounded-md border p-4">
				<h2 class="text-body1 text-default font-bold">{$i18n.dispute.finalize_title}</h2>
				<p class="text-body2 text-muted">{$i18n.dispute.finalize_description}</p>
				<Button onclick={onFinalize} disabled={progress}>
					{$i18n.dispute.finalize_cta}
				</Button>
			</div>
		{/if}

		<!-- ── Evidence list + add form ──────────────────────────────────── -->
		<div class="flex flex-col gap-3">
			<h2 class="text-body1 text-default font-bold">
				{$i18n.dispute.evidence_section_title} ({dispute.evidence.length})
			</h2>
			<EvidenceList items={dispute.evidence} />

			{#if evidenceOpen && (mySide !== 'unknown' || onPanel)}
				<EvidenceForm
					bind:note={evidenceNote}
					bind:url={evidenceUrl}
					bind:hash={evidenceHash}
					{progress}
					onsubmit={onSubmitEvidence}
				/>
			{/if}
		</div>

		<DisputePanelCard {dispute} {phase} />

		{#if error !== undefined}
			<p
				class="border-danger bg-danger/10 text-body2 text-danger rounded-md border p-2"
				role="alert"
			>
				{error}
			</p>
		{/if}

		<div class="mt-auto">
			<Button variant="ghost" fullWidth onclick={back}>{$i18n.dispute.back_to_deal}</Button>
		</div>
	{/if}
</Sheet>

<AppBottomNav />

{#if progress}
	<Backdrop spinner />
{/if}
