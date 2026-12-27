# OrbitEscrow

> **Programmable milestone escrow & dispute vault for Stellar Soroban**

Built for **Stellar Hacks: Full Orbit** (DoraHacks) — Track: **Stellar / Soroban Web3**.

## Links
- **Live Interactive Demo:** https://krishna-manohar123.github.io/stellar-orbit-escrow/
- **Interactive Pitch Deck (PDF-ready):** https://krishna-manohar123.github.io/stellar-orbit-escrow/presentation.html
- **Hackathon Page:** https://dorahacks.io/hackathon/stellar-hacks-full-orbit
- **Submission Deadline:** December 29, 2026
- **Demo Video Required?** No

## Problem Statement
Cross-border freelancers, grant teams, and DAOs lose trust when payments require either full upfront transfers or slow, opaque intermediaries.

## Solution Overview
OrbitEscrow combines a clean Soroban Rust milestone smart contract with an interactive state-machine workbench that lets teams create funded vaults, verify deliverables, trigger automatic releases, and preview XDR transaction payloads.

## Key Features
- Complete Soroban Rust smart contract (`contracts/orbit_escrow.rs`) with unit-ready logic
- Interactive milestone state machine: DRAFT → FUNDED → SUBMITTED → APPROVED → RELEASED
- Dispute freeze & arbiter resolution workflow with timeout refund guard
- Live XDR-style transaction envelope previewer and audit log
- Node.js REST API (`server.js`) mirroring contract state transitions

## Architecture
- **Frontend:** Responsive HTML5, CSS3, Vanilla JS with live SVG visualizations and zero-build deployment (GitHub Pages ready).
- **Backend API:** Zero-dependency Node.js HTTP REST API (`server.js`) exposing domain endpoints under `/api/*`.
- **Pitch Deck:** Interactive 16:9 HTML slide deck (`presentation.html`) with one-click print-to-PDF export.

## Run Locally
```bash
# Run the full-stack backend + frontend server
node server.js
# Open http://localhost:4102
```

## API Endpoints
- `GET /api/health — Service status`
- `GET /api/vaults — List sample escrow vaults`
- `POST /api/transition — Execute validated state transition`

## Ready-to-Paste Submission Summary
**Title:** OrbitEscrow
**Tagline:** Programmable milestone escrow & dispute vault for Stellar Soroban
**Track:** Stellar / Soroban Web3
**Description:** OrbitEscrow is a Stellar/Soroban programmable milestone escrow protocol featuring a Rust smart contract, interactive lifecycle simulator, timeout refund protection, and instant XDR payload inspection.

---
*Built by KRISHNA-MANOHAR123 (krishnamanohar5708@gmail.com)*
