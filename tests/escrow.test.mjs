import test from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, computeDisputeSplit } from '../src/core/escrow.ts';

test('computeDisputeSplit caps arbiter fee at 500 bps', () => {
  const s = computeDisputeSplit(10000, 999);
  assert.equal(s.bps, 500);
  assert.equal(s.fee, 500);
  assert.equal(s.netRecipient, 9500);
});

test('canTransition blocks release before submission', () => {
  assert.equal(canTransition('FUNDED', 'release'), false);
  assert.equal(canTransition('SUBMITTED', 'release'), true);
});
