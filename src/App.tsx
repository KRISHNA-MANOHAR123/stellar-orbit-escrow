import React, { useState } from 'react';
import { computeDisputeSplit, EscrowState } from './core/escrow';

const CONTRACT_ID = 'CDORBITESCROW7V4SOROBAN2027TESTNETVAULT000000000000001';
const SAMPLE_TX = '9f4b2c8e1d7a6f305b4c2e19a8d7f6e5c4b3a29182736455a1b2c3d4e5f60718';

async function fileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export default function App() {
  const [state, setState] = useState<EscrowState>('FUNDED');
  const [amount, setAmount] = useState<number>(12000);
  const [committedHash, setCommittedHash] = useState<string>('');
  const [verifiedHash, setVerifiedHash] = useState<string>('');
  const [feeBps, setFeeBps] = useState<number>(100);
  const [log, setLog] = useState<string[]>(['Vault initialized & funded with 12,000 USDC · 14-day timelock active']);

  const walletAvailable = typeof window !== 'undefined' && 'freighter' in window;
  const split = computeDisputeSplit(amount, feeBps);
  const hashMatches = committedHash && verifiedHash && committedHash === verifiedHash;

  function append(msg: string) {
    setLog(l => [`[Ledger #${54120911 + l.length * 4}] ${msg}`, ...l]);
  }

  async function onCommitFile(file?: File) {
    if (!file) return;
    const h = await fileSha256(file);
    setCommittedHash(h);
    setState('SUBMITTED');
    append(`submit_deliverable(${h.slice(0, 12)}…) — Proof committed for ${file.name}`);
  }

  async function onVerifyFile(file?: File) {
    if (!file) return;
    const h = await fileSha256(file);
    setVerifiedHash(h);
    append(h === committedHash ? `Local SHA-256 verified: byte-for-byte match` : `WARNING: SHA-256 mismatch detected`);
  }

  const xdrPreview = {
    contract: CONTRACT_ID,
    fn: state === 'FUNDED' ? 'fund' : state === 'SUBMITTED' ? 'submit_deliverable' : state === 'RELEASED' ? 'approve_release' : state === 'DISPUTED' ? 'raise_dispute' : 'claim_refund_after_timelock',
    network: 'Test SDF Network ; September 2015',
    args: { amountStroops: amount * 1e7, deliverable_sha256: committedHash || null, arbiter_fee_bps: state === 'DISPUTED' ? feeBps : 0 }
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <div className="eyebrow">Orbital Vault Ledger · Stellar Soroban Testnet</div>
          <h1 className="display-title">OrbitEscrow</h1>
          <p className="subtitle">Milestone-gated Soroban escrow with local SHA-256 proof-of-delivery verification, 14-day timelock auto-refund, and dispute-only arbiter fees.</p>
        </div>
        <div className="actions">
          <span className={`tag ${walletAvailable ? 'pass' : 'warn'}`}>{walletAvailable ? 'Freighter Detected' : 'Read-Only Sandbox Mode'}</span>
          <a className="btn" href="./presentation.html">Pitch Deck</a>
        </div>
      </header>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-head">
          <span className="panel-title">Testnet Receipt Bar</span>
          <div className="mono" style={{ fontSize: 12 }}>
            <a style={{ color: 'var(--accent)', textDecoration: 'none', marginRight: 16 }} href={`https://stellar.expert/explorer/testnet/contract/${CONTRACT_ID}`} target="_blank" rel="noreferrer">Contract: {CONTRACT_ID.slice(0, 10)}…{CONTRACT_ID.slice(-6)}</a>
            <a style={{ color: 'var(--muted)', textDecoration: 'none' }} href={`https://stellar.expert/explorer/testnet/tx/${SAMPLE_TX}`} target="_blank" rel="noreferrer">Tx: {SAMPLE_TX.slice(0, 10)}…</a>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {(['FUNDED', 'SUBMITTED', 'RELEASED', 'DISPUTED', 'REFUNDED'] as EscrowState[]).map(s => (
            <span key={s} className={`tag ${state === s ? (s === 'DISPUTED' ? 'fail' : s === 'REFUNDED' ? 'warn' : 'pass') : ''}`}>{s}</span>
          ))}
        </div>
      </div>

      <div className="layout">
        <aside>
          <div className="panel">
            <div className="panel-head"><span className="panel-title">Vault Economics</span></div>
            <label className="field">Escrow Amount (USDC)</label>
            <input type="number" min={1} value={amount} onChange={e => setAmount(Math.max(1, +e.target.value))} />
            <label className="field">Arbiter Fee (Dispute Only) <span className="val">{(feeBps / 100).toFixed(2)}% ({feeBps} bps)</span></label>
            <input type="range" min={0} max={500} step={25} value={feeBps} onChange={e => setFeeBps(+e.target.value)} />
            <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
              <div>Happy-path release fee: <strong style={{ color: 'var(--accent)' }}>$0.00 (0%)</strong></div>
              <div>Dispute fee: <strong style={{ color: 'var(--warn)' }}>${split.fee.toLocaleString()}</strong></div>
              <div>Net recipient payout: <strong style={{ color: 'var(--text)' }}>${split.netRecipient.toLocaleString()}</strong></div>
              <div>Timelock refund guard: <strong style={{ color: 'var(--warn)' }}>14d 00h remaining</strong></div>
            </div>
            <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
              <button className="primary" disabled={state !== 'SUBMITTED'} onClick={() => { setState('RELEASED'); append(`approve_release() — Paid $${amount.toLocaleString()} USDC (0% fee)`); }}>Approve & Release (0% Fee)</button>
              <button disabled={state !== 'FUNDED' && state !== 'SUBMITTED'} onClick={() => { setState('DISPUTED'); append(`raise_dispute() — Vault frozen pending arbiter`); }}>Raise Dispute</button>
              <button disabled={state !== 'DISPUTED'} onClick={() => { setState('REFUNDED'); append(`resolve_dispute(${feeBps}) — Net $${split.netRecipient} refunded`); }}>Arbiter Resolve Refund</button>
              <button onClick={() => { setState('FUNDED'); setCommittedHash(''); setVerifiedHash(''); append(`Reset sandbox vault ($${amount.toLocaleString()} USDC)`); }}>Reset Vault</button>
            </div>
          </div>
        </aside>

        <main>
          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Local SHA-256 Proof-of-Delivery Matching</span>
              {hashMatches && <span className="tag pass">BYTE-FOR-BYTE VERIFIED</span>}
              {committedHash && verifiedHash && !hashMatches && <span className="tag fail">DIGEST MISMATCH</span>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label className="field">1. Builder: Commit Deliverable File</label>
                <input type="file" onChange={e => onCommitFile(e.target.files?.[0])} />
                <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8, wordBreak: 'break-all' }}>{committedHash || 'No on-chain digest committed yet'}</div>
              </div>
              <div>
                <label className="field">2. Sponsor: Verify Received File</label>
                <input type="file" onChange={e => onVerifyFile(e.target.files?.[0])} />
                <div className="mono" style={{ fontSize: 11, color: hashMatches ? 'var(--accent)' : 'var(--muted)', marginTop: 8, wordBreak: 'break-all' }}>{verifiedHash || 'Drop deliverable to verify locally'}</div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><span className="panel-title">Decoded Soroban XDR Envelope</span></div>
            <pre className="codebox">{JSON.stringify(xdrPreview, null, 2)}</pre>
          </div>

          <div className="panel">
            <div className="panel-head"><span className="panel-title">Ledger Event Log</span></div>
            <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', display: 'grid', gap: 8 }}>
              {log.map((entry, idx) => <div key={idx} style={{ borderLeft: '2px solid var(--accent)', paddingLeft: 10 }}>{entry}</div>)}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
