export type EscrowState = 'FUNDED' | 'SUBMITTED' | 'RELEASED' | 'DISPUTED' | 'REFUNDED';

export interface EscrowVaultModel {
  id: string;
  title: string;
  amountUsdc: number;
  timelockTs: number;
  state: EscrowState;
  deliverableHash: string | null;
}

export function computeDisputeSplit(amount: number, arbiterFeeBps = 100) {
  const safeAmt = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const safeBps = Math.max(0, Math.min(500, Math.round(arbiterFeeBps)));
  const fee = Math.round((safeAmt * safeBps) / 10000 * 100) / 100;
  return { fee, netRecipient: Math.round((safeAmt - fee) * 100) / 100, bps: safeBps };
}

export function canTransition(current: EscrowState, action: 'submit' | 'release' | 'dispute' | 'refund_timelock' | 'resolve'): boolean {
  if (action === 'submit') return current === 'FUNDED';
  if (action === 'release') return current === 'SUBMITTED';
  if (action === 'dispute') return current === 'FUNDED' || current === 'SUBMITTED';
  if (action === 'refund_timelock') return current === 'FUNDED';
  if (action === 'resolve') return current === 'DISPUTED';
  return false;
}

export function isTimelockExpired(nowSec: number, timelockTs: number): boolean {
  return nowSec >= timelockTs;
}
