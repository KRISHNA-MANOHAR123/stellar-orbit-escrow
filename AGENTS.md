# AGENTS.md — Run Steps for Automated Readers

## Prerequisites
- Node.js 22+ and npm (for frontend, tests, and static server)
- Rust stable toolchain with `wasm32-unknown-unknown` target + `stellar` CLI (for compiling/deploying `contracts/src/lib.rs`)

## Env Vars
| Variable | Purpose | Required |
|---|---|---|
| `PORT` | Optional server port for `npm start` (default `4102`) | No |

No secret keys are required to run the frontend, tests, or static server.

## Single Demo Command
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

## Verification Commands
```bash
npm test                                    # JS core & server path-traversal tests (4 tests)
npx tsc --noEmit                            # TypeScript strict check
npm run build                               # Production Vite build -> dist/
npm start                                   # Hardened ESM server serving dist/ + /api/health
cargo test --manifest-path contracts/Cargo.toml   # 9 Soroban Rust tests (requires Rust toolchain)
```
