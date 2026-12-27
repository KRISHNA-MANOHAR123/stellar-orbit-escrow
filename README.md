# OrbitEscrow

**Orbital Vault Ledger** — Programmable Stellar Soroban milestone escrow, local SHA-256 proof-of-delivery verifier, and dispute arbiter.

## Live Links
- Live Workbench: https://krishna-manohar123.github.io/stellar-orbit-escrow/
- Pitch Deck: https://krishna-manohar123.github.io/stellar-orbit-escrow/presentation.html

## Build & Deploy Soroban Contract (Testnet)
```bash
stellar contract build --manifest-path contracts/Cargo.toml
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/orbit_escrow.wasm \
  --source deployer --network testnet
```

## Run Frontend & Tests
```bash
npm install
npm test
npm run dev
```
