# Architecture — OrbitEscrow

## System Flow
```text
Soroban Rust contract (contracts/src/lib.rs + Cargo.toml) + React/TS role workbench (Sponsor/Builder/Arbiter) + WebGL 3D Vault Gyroscope + client-side Web Crypto SHA-256 matcher.
```

## Core Differentiator
Demonstrates the entire multi-milestone escrow lifecycle with real Soroban token::Client transfers, single-init protection, state-before-transfer pattern, and browser-local SHA-256 proof-of-delivery verification.

## Key Limitations & Honesty Disclosure
Testnet only; no fabricated Contract IDs or fake tx hashes. Live on-chain signing requires deploying the Rust contract via stellar CLI and pasting your real Contract ID.

## 3–5 Minute Demonstration Script
1. Orbit the 3D vault gyroscope and switch states to show color-coded transitions. 2. Switch Sponsor/Builder/Arbiter role tabs. 3. Run the 60s Guided Demo or drop any local file to compute SHA-256 proof-of-delivery. 4. Show the 0% happy-path vs dispute-only <=500 bps arbiter fee split.
