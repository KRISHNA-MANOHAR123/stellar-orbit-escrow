// OrbitEscrow - Soroban Milestone Escrow Reference Contract
#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol, symbol_short};

#[contracttype]
#[derive(Clone, Eq, PartialEq)]
pub enum VaultState {
    Funded,
    Submitted,
    Released,
    Disputed,
    Refunded,
}

#[contracttype]
#[derive(Clone)]
pub struct Milestone {
    pub sponsor: Address,
    pub builder: Address,
    pub arbiter: Address,
    pub amount: i128,
    pub state: VaultState,
}

#[contract]
pub struct OrbitEscrowContract;

#[contractimpl]
impl OrbitEscrowContract {
    pub fn init(env: Env, sponsor: Address, builder: Address, arbiter: Address, amount: i128) -> Symbol {
        sponsor.require_auth();
        let m = Milestone { sponsor, builder, arbiter, amount, state: VaultState::Funded };
        env.storage().instance().set(&symbol_short!("VAULT"), &m);
        symbol_short!("FUNDED")
    }

    pub fn submit_work(env: Env) -> Symbol {
        let mut m: Milestone = env.storage().instance().get(&symbol_short!("VAULT")).unwrap();
        m.builder.require_auth();
        assert!(m.state == VaultState::Funded, "Vault must be funded");
        m.state = VaultState::Submitted;
        env.storage().instance().set(&symbol_short!("VAULT"), &m);
        symbol_short!("SUBMIT")
    }

    pub fn release(env: Env) -> Symbol {
        let mut m: Milestone = env.storage().instance().get(&symbol_short!("VAULT")).unwrap();
        m.sponsor.require_auth();
        assert!(m.state == VaultState::Submitted, "Work must be submitted");
        m.state = VaultState::Released;
        env.storage().instance().set(&symbol_short!("VAULT"), &m);
        symbol_short!("RELEASED")
    }

    pub fn dispute(env: Env) -> Symbol {
        let mut m: Milestone = env.storage().instance().get(&symbol_short!("VAULT")).unwrap();
        m.sponsor.require_auth();
        m.state = VaultState::Disputed;
        env.storage().instance().set(&symbol_short!("VAULT"), &m);
        symbol_short!("DISPUTED")
    }

    pub fn resolve_refund(env: Env) -> Symbol {
        let mut m: Milestone = env.storage().instance().get(&symbol_short!("VAULT")).unwrap();
        m.arbiter.require_auth();
        assert!(m.state == VaultState::Disputed, "Must be disputed");
        m.state = VaultState::Refunded;
        env.storage().instance().set(&symbol_short!("VAULT"), &m);
        symbol_short!("REFUNDED")
    }
}
