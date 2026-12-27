# Testing — OrbitEscrow

## Verified Test Status
- **Result:** 2/2 JS core tests passing (tests/escrow.test.mjs) + 1 Soroban Rust unit test in contracts/src/lib.rs (soroban_sdk::testutils).
- All tests import the **real production modules** from `src/` (no duplicated test logic).

## Run Tests Locally
```bash
node --test tests/*.test.mjs
# or via npm script:
npm test
```
