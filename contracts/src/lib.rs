#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, Address, BytesN, Env, Symbol, symbol_short};

#[contracttype]
#[derive(Clone, Eq, PartialEq, Debug)]
pub enum EscrowState {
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
    pub token: Address,
    pub amount: i128,
    pub timelock_ts: u64,
    pub deliverable_hash: Option<BytesN<32>>,
    pub state: EscrowState,
}

const KEY: Symbol = symbol_short!("VAULT");

#[contract]
pub struct OrbitEscrow;

#[contractimpl]
impl OrbitEscrow {
    pub fn init_escrow(
        env: Env,
        sponsor: Address,
        builder: Address,
        arbiter: Address,
        token_addr: Address,
        amount: i128,
        timelock_ts: u64,
    ) {
        assert!(!env.storage().instance().has(&KEY), "vault already initialized");
        sponsor.require_auth();
        assert!(amount > 0, "amount must be positive");
        assert!(timelock_ts > env.ledger().timestamp(), "timelock must be in the future");

        let client = token::Client::new(&env, &token_addr);
        let vault = EscrowVault {
            sponsor: sponsor.clone(),
            builder,
            arbiter,
            token: token_addr,
            amount,
            timelock_ts,
            deliverable_hash: None,
            state: EscrowState::Funded,
        };
        env.storage().instance().set(&KEY, &vault);
        client.transfer(&sponsor, &env.current_contract_address(), &amount);
    }

    pub fn submit_deliverable(env: Env, digest: BytesN<32>) {
        let mut vault: EscrowVault = env.storage().instance().get(&KEY).expect("not initialized");
        vault.builder.require_auth();
        assert!(vault.state == EscrowState::Funded, "must be funded");
        vault.deliverable_hash = Some(digest);
        vault.state = EscrowState::Submitted;
        env.storage().instance().set(&KEY, &vault);
    }

    pub fn approve_release(env: Env) {
        let mut vault: EscrowVault = env.storage().instance().get(&KEY).expect("not initialized");
        vault.sponsor.require_auth();
        assert!(vault.state == EscrowState::Submitted, "deliverable required");
        let client = token::Client::new(&env, &vault.token);
        vault.state = EscrowState::Released;
        env.storage().instance().set(&KEY, &vault);
        client.transfer(&env.current_contract_address(), &vault.builder, &vault.amount);
    }

    pub fn raise_dispute(env: Env, caller: Address) {
        let mut vault: EscrowVault = env.storage().instance().get(&KEY).expect("not initialized");
        caller.require_auth();
        assert!(caller == vault.sponsor || caller == vault.builder, "unauthorized");
        assert!(vault.state == EscrowState::Funded || vault.state == EscrowState::Submitted, "invalid state");
        vault.state = EscrowState::Disputed;
        env.storage().instance().set(&KEY, &vault);
    }

    pub fn resolve_dispute(env: Env, arbiter_fee_bps: u32, refund_sponsor: bool) {
        let mut vault: EscrowVault = env.storage().instance().get(&KEY).expect("not initialized");
        vault.arbiter.require_auth();
        assert!(vault.state == EscrowState::Disputed, "not disputed");
        assert!(arbiter_fee_bps <= 500, "fee cap 500 bps (5%)");

        let fee = vault.amount.checked_mul(arbiter_fee_bps as i128).unwrap().checked_div(10000).unwrap();
        let net = vault.amount.checked_sub(fee).unwrap();
        let recipient = if refund_sponsor { vault.sponsor.clone() } else { vault.builder.clone() };
        let client = token::Client::new(&env, &vault.token);

        vault.state = if refund_sponsor { EscrowState::Refunded } else { EscrowState::Released };
        env.storage().instance().set(&KEY, &vault);

        if fee > 0 {
            client.transfer(&env.current_contract_address(), &vault.arbiter, &fee);
        }
        client.transfer(&env.current_contract_address(), &recipient, &net);
    }

    pub fn claim_refund_after_timelock(env: Env) {
        let mut vault: EscrowVault = env.storage().instance().get(&KEY).expect("not initialized");
        vault.sponsor.require_auth();
        assert!(vault.state == EscrowState::Funded, "must be funded");
        assert!(env.ledger().timestamp() >= vault.timelock_ts, "timelock active");
        let client = token::Client::new(&env, &vault.token);
        vault.state = EscrowState::Refunded;
        env.storage().instance().set(&KEY, &vault);
        client.transfer(&env.current_contract_address(), &vault.sponsor, &vault.amount);
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::{Address as _, Ledger as _};
    use soroban_sdk::Env;

    fn setup<'a>(env: &'a Env) -> (OrbitEscrowClient<'a>, Address, Address, Address, Address, token::Client<'a>) {
        env.mock_all_auths();
        let cid = env.register_contract(None, OrbitEscrow);
        let client = OrbitEscrowClient::new(env, &cid);
        let admin = Address::generate(env);
        let tok_addr = env.register_stellar_asset_contract_v2(admin).address();
        let sac = token::StellarAssetClient::new(env, &tok_addr);
        let tok = token::Client::new(env, &tok_addr);
        let sponsor = Address::generate(env);
        let builder = Address::generate(env);
        let arbiter = Address::generate(env);
        sac.mint(&sponsor, &10_000);
        (client, tok_addr, sponsor, builder, arbiter, tok)
    }

    #[test]
    fn happy_path_fund_submit_approve() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, tok) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.submit_deliverable(&BytesN::from_array(&env, &[7u8; 32]));
        c.approve_release();
        assert_eq!(tok.balance(&b), 10_000);
    }

    #[test]
    fn refund_after_timelock_succeeds() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, tok) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        env.ledger().set_timestamp(1_001);
        c.claim_refund_after_timelock();
        assert_eq!(tok.balance(&s), 10_000);
    }

    #[test]
    #[should_panic(expected = "timelock active")]
    fn refund_before_timelock_fails() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, _) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.claim_refund_after_timelock();
    }

    #[test]
    fn dispute_resolved_to_builder_with_fee() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, tok) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.raise_dispute(&s);
        c.resolve_dispute(&100, &false);
        assert_eq!(tok.balance(&a), 100);
        assert_eq!(tok.balance(&b), 9_900);
    }

    #[test]
    fn dispute_resolved_to_sponsor() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, tok) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.raise_dispute(&b);
        c.resolve_dispute(&200, &true);
        assert_eq!(tok.balance(&a), 200);
        assert_eq!(tok.balance(&s), 9_800);
    }

    #[test]
    #[should_panic(expected = "fee cap 500 bps")]
    fn arbiter_fee_above_500_bps_rejected() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, _) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.raise_dispute(&s);
        c.resolve_dispute(&501, &false);
    }

    #[test]
    #[should_panic(expected = "unauthorized")]
    fn unauthorized_dispute_caller_rejected() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, _) = setup(&env);
        let stranger = Address::generate(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.raise_dispute(&stranger);
    }

    #[test]
    #[should_panic(expected = "vault already initialized")]
    fn reinitialization_rejected() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, _) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.init_escrow(&s, &b, &a, &tok_addr, &5_000, &2_000);
    }

    #[test]
    #[should_panic(expected = "deliverable required")]
    fn approve_before_submit_rejected() {
        let env = Env::default();
        let (c, tok_addr, s, b, a, _) = setup(&env);
        c.init_escrow(&s, &b, &a, &tok_addr, &10_000, &1_000);
        c.approve_release();
    }
}
