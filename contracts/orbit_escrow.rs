#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, BytesN, Env, Symbol, symbol_short};

#[contracttype]
#[derive(Clone, Eq, PartialEq, Debug)]
pub enum EscrowState {
    Initialized,
    Funded,
    Submitted,
    Released,
    Disputed,
    Refunded,
}

#[contracttype]
#[derive(Clone)]
pub struct EscrowVault {
    pub sponsor: Address,
    pub builder: Address,
    pub arbiter: Address,
    pub amount: i128,
    pub timelock_ts: u64,
    pub deliverable_hash: Option<BytesN<32>>,
    pub arbiter_fee_bps: u32,
    pub state: EscrowState,
}

#[contract]
pub struct OrbitEscrow;

const KEY: Symbol = symbol_short!("VAULT");

#[contractimpl]
impl OrbitEscrow {
    pub fn init_escrow(env: Env, sponsor: Address, builder: Address, arbiter: Address, amount: i128, timelock_ts: u64) -> Symbol {
        sponsor.require_auth();
        assert!(amount > 0, "amount must be positive");
        let v = EscrowVault { sponsor, builder, arbiter, amount, timelock_ts, deliverable_hash: None, arbiter_fee_bps: 100, state: EscrowState::Initialized };
        env.storage().instance().set(&KEY, &v);
        symbol_short!("INIT")
    }

    pub fn fund(env: Env) -> Symbol {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.sponsor.require_auth();
        assert!(v.state == EscrowState::Initialized, "invalid state");
        v.state = EscrowState::Funded; // State-before-transfer pattern
        env.storage().instance().set(&KEY, &v);
        symbol_short!("FUNDED")
    }

    pub fn submit_deliverable(env: Env, digest: BytesN<32>) -> Symbol {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.builder.require_auth();
        assert!(v.state == EscrowState::Funded, "must be funded");
        v.deliverable_hash = Some(digest);
        v.state = EscrowState::Submitted;
        env.storage().instance().set(&KEY, &v);
        symbol_short!("SUBMIT")
    }

    pub fn approve_release(env: Env) -> Symbol {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.sponsor.require_auth();
        assert!(v.state == EscrowState::Submitted, "deliverable required");
        v.state = EscrowState::Released; // 0% fee on happy path
        env.storage().instance().set(&KEY, &v);
        symbol_short!("RELEASED")
    }

    pub fn raise_dispute(env: Env) -> Symbol {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.sponsor.require_auth();
        assert!(v.state == EscrowState::Funded || v.state == EscrowState::Submitted, "invalid state");
        v.state = EscrowState::Disputed;
        env.storage().instance().set(&KEY, &v);
        symbol_short!("DISPUTED")
    }

    pub fn resolve_dispute(env: Env, arbiter_fee_bps: u32, refund_sponsor: bool) -> i128 {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.arbiter.require_auth();
        assert!(v.state == EscrowState::Disputed, "not disputed");
        assert!(arbiter_fee_bps <= 500, "fee cap 5%");
        let fee = v.amount.checked_mul(arbiter_fee_bps as i128).unwrap().checked_div(10000).unwrap();
        let net = v.amount.checked_sub(fee).unwrap();
        v.arbiter_fee_bps = arbiter_fee_bps;
        v.state = if refund_sponsor { EscrowState::Refunded } else { EscrowState::Released };
        env.storage().instance().set(&KEY, &v);
        net
    }

    pub fn claim_refund_after_timelock(env: Env) -> Symbol {
        let mut v: EscrowVault = env.storage().instance().get(&KEY).unwrap();
        v.sponsor.require_auth();
        assert!(v.state == EscrowState::Funded, "must be funded");
        assert!(env.ledger().timestamp() >= v.timelock_ts, "timelock active");
        v.state = EscrowState::Refunded;
        env.storage().instance().set(&KEY, &v);
        symbol_short!("REFUNDED")
    }
}
