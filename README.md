# OrbitEscrow

**Orbital Vault Ledger** — Stellar Soroban milestone escrow with local SHA-256 deliverable verification, multi-milestone role views (`Sponsor` / `Builder` / `Arbiter`), and a real Soroban token-client Rust contract.

## Real vs Simulated
- **Real:** Soroban Rust contract (`contracts/src/lib.rs`) using `token::Client`, single-init guard, state-before-transfer pattern, checked arithmetic, and `soroban_sdk::testutils` unit test. Client-side SHA-256 hashing via Web Crypto API.
- **Simulation:** Until you deploy the contract to Stellar Testnet and paste your real Contract ID into the UI header, the browser runs in honest **Simulation Sandbox** mode (no invented contract IDs or fake transaction hashes).

## Build & Deploy Soroban Contract
```bash
cargo test --manifest-path contracts/Cargo.toml
stellar contract build --manifest-path contracts/Cargo.toml
stellar contract deploy --wasm contracts/target/wasm32-unknown-unknown/release/orbit_escrow.wasm --source deployer --network testnet
```

## Run Frontend & Tests
```bash
npm install
npm test
npm run dev
```
