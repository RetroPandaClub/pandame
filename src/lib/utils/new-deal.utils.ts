import { DealModes, type DealMode } from '$lib/enums/deal-mode';

/**
 * A deal without a counterparty is a tip, which whoever creates it pays: who
 * asks to receive must name the payer.
 */
export const isPayerMissing = ({
	mode,
	counterpartyText
}: {
	mode: DealMode;
	counterpartyText: string;
}): boolean => mode === DealModes.Receive && counterpartyText.trim().length === 0;
