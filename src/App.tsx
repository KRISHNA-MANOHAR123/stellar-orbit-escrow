import React, { useState } from 'react';
import { canTransition, computeDisputeSplit, EscrowState, EscrowVaultModel } from './core/escrow';

type Role = 'sponsor' | 'builder' | 'arbiter';

async function sha256Bytes(bytes: BufferSource): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const INITIAL_VAULT: EscrowVaultModel = {
  id: 'VAULT-01',
  title: 'Single-Vault Soroban Escrow (one vault per deployment)',
  amountUsdc: 10000,
  timelockTs: Math.floor(Date.now() / 1000) + 14 * 86400,
  state: 'FUNDED',
  deliverableHash: null
};

export default function App() {
  const [role, setRole] = useState<Role>('sponsor');
  const [vault, setVault] = useState<EscrowVaultModel>(INITIAL_VAULT);
  const [feeBps, setFeeBps] = useState(100);
  const [verifyHash, setVerifyHash] = useState('');
  const [contractId, setContractId] = useState('');
  const [log, setLog] = useState<string[]>(['Simulation sandbox active — deploy contracts/src/lib.rs to Stellar Testnet to link live receipts.']);

  const walletAvailable = typeof window !== 'undefined' && 'freighter' in window;
  const split = computeDisputeSplit(vault.amountUsdc, feeBps);
  const hashMatch = Boolean(vault.deliverableHash && verifyHash && vault.deliverableHash === verifyHash);

  function append(msg: string) {
    setLog(l => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...l]);
  }

  function updateState(next: EscrowState, msg: string, hash?: string | null) {
    setVault(v => ({ ...v, state: next, deliverableHash: hash !== undefined ? hash : v.deliverableHash }));
    append(`[Simulation] ${msg}`);
  }

  async function onCommit(file?: File) {
    if (!file || !canTransition(vault.state, 'submit')) return;
    const h = await sha256Bytes(await file.arrayBuffer());
    updateState('SUBMITTED', `submit_deliverable(${h.slice(0, 12)}…) committed for ${file.name}`, h);
  }

  async function onVerify(file?: File) {
    if (!file) return;
    const h = await sha256Bytes(await file.arrayBuffer());
    setVerifyHash(h);
    append(h === vault.deliverableHash ? `[Local Check] SHA-256 matched byte-for-byte` : `[Local Check] SHA-256 MISMATCH`);
  }

  async function runGuidedDemo() {
    const demoDigest = await sha256Bytes(new TextEncoder().encode('OrbitEscrow Demo Deliverable v1'));
    setRole('sponsor');
    setVerifyHash(demoDigest);
    setVault(v => ({ ...v, state: 'SUBMITTED', deliverableHash: demoDigest }));
    append(`[Guided Demo] Computed SHA-256("OrbitEscrow Demo Deliverable v1") = ${demoDigest.slice(0, 14)}… — ready for Sponsor release or Dispute.`);
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <div className="eyebrow">Orbital Vault Ledger · Single-Vault Soroban Escrow (Simulation Mode)</div>
          <h1 className="display-title">OrbitEscrow</h1>
          <p className="subtitle">One programmable escrow vault per deployment with local SHA-256 deliverable verification, 14-day timelock guard, and dispute-only arbiter fees.</p>
        </div>
        <div className="actions">
          <span className="tag warn">{contractId ? 'Contract ID Linked' : 'Simulation — Not Deployed'}</span>
          <span className={`tag ${walletAvailable ? 'pass' : 'warn'}`}>{walletAvailable ? 'Freighter Detected' : 'No Wallet Extension'}</span>
          <button onClick={runGuidedDemo}>60s Guided Demo</button>
          <a className="btn" href="./3d.html">3D View</a>
          <a className="btn" href="./presentation.html">Pitch Deck</a>
        </div>
      </header>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-head"><span className="panel-title">Stellar Testnet Contract ID (No Fake IDs)</span></div>
        <input type="text" placeholder="Paste deployed Soroban Testnet Contract ID (C...) — leave blank for Simulation mode" value={contractId} onChange={e => setContractId(e.target.value.trim())} />
        {contractId.startsWith('C') && contractId.length >= 50 && (
          <div className="mono" style={{ fontSize: 12, marginTop: 8 }}>
            <a style={{ color: 'var(--accent)', textDecoration: 'none' }} href={`https://stellar.expert/explorer/testnet/contract/${encodeURIComponent(contractId)}`} target="_blank" rel="noreferrer">View on Stellar Expert Testnet →</a>
          </div>
        )}
      </div>

      <div className="layout">
        <aside>
          <div className="panel">
            <div className="panel-head"><span className="panel-title">Role View</span></div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {(['sponsor', 'builder', 'arbiter'] as Role[]).map(r => (
                <button key={r} className={role === r ? 'primary' : ''} onClick={() => setRole(r)}>{r}</button>
              ))}
            </div>
            <div className="panel-head"><span className="panel-title">Dispute Fee Calculator</span></div>
            <label className="field">Arbiter Fee (Dispute Only) <span className="val">{(feeBps / 100).toFixed(2)}%</span></label>
            <input type="range" min={0} max={500} step={25} value={feeBps} onChange={e => setFeeBps(+e.target.value)} />
            <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10 }}>
              <div>Happy-path fee: <strong style={{ color: 'var(--accent)' }}>$0.00 (0%)</strong></div>
              <div>Dispute fee: <strong style={{ color: 'var(--warn)' }}>${split.fee.toLocaleString()}</strong></div>
              <div>Net payout: <strong style={{ color: 'var(--text)' }}>${split.netRecipient.toLocaleString()}</strong></div>
            </div>
          </div>
        </aside>

        <main>
          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">{vault.id}: ${vault.amountUsdc.toLocaleString()} USDC — {vault.state}</span>
              <span className={`tag ${vault.state === 'DISPUTED' ? 'fail' : vault.state === 'RELEASED' ? 'pass' : 'warn'}`}>{vault.state}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <button className="primary" disabled={role !== 'sponsor' || !canTransition(vault.state, 'release')} onClick={() => updateState('RELEASED', `approve_release() — $${vault.amountUsdc.toLocaleString()} (0% fee)`)}>Approve & Release</button>
              <button disabled={!canTransition(vault.state, 'dispute') || role === 'arbiter'} onClick={() => updateState('DISPUTED', `raise_dispute() by ${role}`)}>Raise Dispute</button>
              <button disabled={role !== 'arbiter' || !canTransition(vault.state, 'resolve')} onClick={() => updateState('REFUNDED', `resolve_dispute(${feeBps} bps) — Refunded net $${split.netRecipient}`)}>Arbiter Refund Sponsor</button>
              <button disabled={role !== 'sponsor' || !canTransition(vault.state, 'refund_timelock')} onClick={() => updateState('REFUNDED', `claim_refund_after_timelock() simulated`)}>Timelock Refund</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div>
                <label className="field">Builder: Commit Deliverable File (SHA-256)</label>
                <input type="file" disabled={role !== 'builder' || !canTransition(vault.state, 'submit')} onChange={e => onCommit(e.target.files?.[0])} />
                <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, wordBreak: 'break-all' }}>{vault.deliverableHash || 'No digest committed yet'}</div>
              </div>
              <div>
                <label className="field">Sponsor / Arbiter: Verify File Locally</label>
                <input type="file" onChange={e => onVerify(e.target.files?.[0])} />
                <div className="mono" style={{ fontSize: 11, color: hashMatch ? 'var(--accent)' : 'var(--muted)', marginTop: 6, wordBreak: 'break-all' }}>
                  {verifyHash ? (hashMatch ? `MATCH: ${verifyHash.slice(0, 24)}…` : `MISMATCH: ${verifyHash.slice(0, 24)}…`) : 'Drop file to compare locally'}
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><span className="panel-title">Activity Log (Local Simulation)</span></div>
            <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', display: 'grid', gap: 6 }}>
              {log.map((l, i) => <div key={i} style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 10 }}>{l}</div>)}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
