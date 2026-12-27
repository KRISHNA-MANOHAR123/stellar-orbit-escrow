# Testing — OrbitEscrow

## Verified JS & Server Tests (`tests/escrow.test.mjs` — 4 tests, executed via `npm test`)
1. `computeDisputeSplit` caps arbiter fee at `500 bps` (`5%`).
2. `canTransition` enforces the full lifecycle (`FUNDED -> SUBMITTED -> RELEASED / DISPUTED / REFUNDED`).
3. `isTimelockExpired` blocks refunds before timelock expiry and allows them after.
4. `resolveSafeDistPath` rejects `/../package.json`, URL-encoded `/%2e%2e/package.json`, and `/../../etc/passwd`.

## Soroban Rust Tests (`contracts/src/lib.rs` — 9 tests, NOT executed in this environment)
`rustc` / `cargo` are not installed on this machine. Once installed, run `cargo test --manifest-path contracts/Cargo.toml` to execute all 9 tests:
- `happy_path_fund_submit_approve`
- `refund_after_timelock_succeeds`
- `refund_before_timelock_fails`
- `dispute_resolved_to_builder_with_fee`
- `dispute_resolved_to_sponsor`
- `arbiter_fee_above_500_bps_rejected`
- `unauthorized_dispute_caller_rejected`
- `reinitialization_rejected`
- `approve_before_submit_rejected`
