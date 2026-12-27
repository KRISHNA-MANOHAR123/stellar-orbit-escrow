import test from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, computeDisputeSplit, isTimelockExpired } from '../src/core/escrow.ts';
import { resolveSafeDistPath } from '../server.js';

test('computeDisputeSplit caps arbiter fee at 500 bps', () => {
  const s = computeDisputeSplit(10000, 999);
  assert.equal(s.bps, 500);
  assert.equal(s.fee, 500);
  assert.equal(s.netRecipient, 9500);
});

test('canTransition enforces full lifecycle state machine', () => {
  assert.equal(canTransition('FUNDED', 'release'), false);
  assert.equal(canTransition('FUNDED', 'submit'), true);
  assert.equal(canTransition('SUBMITTED', 'release'), true);
  assert.equal(canTransition('SUBMITTED', 'refund_timelock'), false);
  assert.equal(canTransition('FUNDED', 'refund_timelock'), true);
  assert.equal(canTransition('DISPUTED', 'resolve'), true);
  assert.equal(canTransition('RELEASED', 'dispute'), false);
});

test('isTimelockExpired blocks early refunds and allows expired ones', () => {
  assert.equal(isTimelockExpired(999, 1000), false);
  assert.equal(isTimelockExpired(1000, 1000), true);
  assert.equal(isTimelockExpired(1005, 1000), true);
});

test('server resolveSafeDistPath blocks path traversal and encoded dot-dot', () => {
  assert.equal(resolveSafeDistPath('/../package.json'), null);
  assert.equal(resolveSafeDistPath('/%2e%2e/package.json'), null);
  assert.equal(resolveSafeDistPath('/../../etc/passwd'), null);
  assert.ok(resolveSafeDistPath('/index.html')?.endsWith('index.html'));
});
