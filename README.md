# OrbitEscrow

**Orbital Vault Ledger** — Single-vault Stellar Soroban escrow (one escrow vault per deployment) with local SHA-256 deliverable verification, 14-day timelock auto-refund, and dispute-only arbiter fees (`<= 500 bps`).

## Status
- **On-chain:** Soroban Rust contract (`contracts/src/lib.rs`) using `token::Client`, single-init guard, state-before-transfer pattern, checked arithmetic, and **9 Rust unit tests** (`soroban_sdk::testutils`). Not yet compiled/deployed in this environment (`rustc`, `cargo`, `stellar` CLI unavailable). See [docs/ONCHAIN.md](./docs/ONCHAIN.md).
- **Simulated:** Browser UI runs in honest **Simulation Mode** until you deploy the contract and paste a real `C...` Testnet Contract ID.
- **Not built:** Multi-milestone storage in a single deployment (this contract enforces **one escrow vault per deployment**), live Freighter transaction signing via `@stellar/stellar-sdk`.

## How to Run
```bash
npm install
npm run dev      # Frontend workbench on http://localhost:5173
npm test         # 4 real JS/server tests (escrow logic + path traversal protection)
npx tsc --noEmit # TypeScript strict check
npm run build    # Production build -> dist/
npm start        # Hardened ESM server serving dist/ and /api/health
```

## Live Pages
- Workbench (`/`): https://krishna-manohar123.github.io/stellar-orbit-escrow/
- Interactive 3D View (`/3d.html`): https://krishna-manohar123.github.io/stellar-orbit-escrow/3d.html
- Pitch Deck (`/presentation.html`): https://krishna-manohar123.github.io/stellar-orbit-escrow/presentation.html

## License
MIT License — see [LICENSE](./LICENSE).
