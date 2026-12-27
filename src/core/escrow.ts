export type EscrowState = 'FUNDED' | 'SUBMITTED' | 'RELEASED' | 'DISPUTED' | 'REFUNDED';

export function computeDisputeSplit(amount: number, arbiterFeeBps = 100) {
  const safeBps = Math.max(0, Math.min(500, arbiterFeeBps));
  const fee = Math.round((amount * safeBps) / 10000 * 100) / 100;
  return { fee, netRecipient: Math.round((amount - fee) * 100) / 100, bps: safeBps };
}
