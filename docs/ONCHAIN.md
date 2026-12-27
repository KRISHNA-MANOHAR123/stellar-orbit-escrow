# On-Chain Evidence — OrbitEscrow (Stellar Testnet)

## Current Status
- **Not yet deployed** from this build environment because `rustc`, `cargo`, and the `stellar` CLI are not installed on this machine.
- **No fabricated Contract IDs or transaction hashes** are recorded here.

## How to Build, Test & Deploy (Once Rust + Stellar CLI Are Installed)
```bash
cargo test --manifest-path contracts/Cargo.toml
stellar contract build --manifest-path contracts/Cargo.toml
stellar contract deploy --wasm contracts/target/wasm32-unknown-unknown/release/orbit_escrow.wasm --source deployer --network testnet
```
After deploying, record your real `C...` Contract ID, each transaction hash (`init_escrow`, `submit_deliverable`, `approve_release`), Horizon links, ledger numbers, and before/after token balances here.
