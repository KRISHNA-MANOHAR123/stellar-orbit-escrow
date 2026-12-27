import test from 'node:test';
import assert from 'node:assert/strict';

function computeDisputeSplit(amount, arbiterFeeBps = 100) {
  const safeBps = Math.max(0, Math.min(500, arbiterFeeBps));
  const fee = Math.round((amount * safeBps) / 10000 * 100) / 100;
  return { fee, netRecipient: Math.round((amount - fee) * 100) / 100, bps: safeBps };
}

test('dispute arbiter fee math and conservation', () => {
  const r = computeDisputeSplit(12000, 100);
  assert.equal(r.fee, 120);
  assert.equal(r.netRecipient, 11880);
  assert.equal(r.fee + r.netRecipient, 12000);
});

test('arbiter fee capped at 500 bps (5%)', () => {
  const r = computeDisputeSplit(1000, 900);
  assert.equal(r.bps, 500);
  assert.equal(r.fee, 50);
});
