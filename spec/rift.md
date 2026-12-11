# RIFT: asset state machine

**Status:** describes what `on-chain/validators/rift.ak` enforces at the commit
this file lands in. Where the code and this document disagree, the code is
what runs; the disagreement is a bug to be reported, not resolved silently.
Every rule below cites the validator branch that enforces it.

## 1. What RIFT is, in one paragraph

RIFT registers one real-world asset (in the demo, a house) as a unique token
whose datum carries the asset's **material state**. A set of authorized
attesters can claim that the asset's state changed, confirm that claim by
quorum, and let a challenge window run. Once a confirmed claim survives that
window, the new state is final, and operations that require a healthy asset
are rejected by the validator.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

That split is the design, not a limitation to apologise for:

| Question | Who answers it | Where |
|---|---|---|
| Did a fire, flood or structural failure happen? | Human attesters, off-chain | Outside Cardano |
| What evidence supports that? | Attesters; the evidence is stored off-chain | Outside Cardano; only a reference to it goes on-chain |
| Who may claim it, how many must confirm, how long can it be disputed? | Validator parameters | On-chain, fixed at deployment |
| Once confirmed and unchallenged, what is no longer allowed? | The validator | On-chain |

## 2. Actors

| Actor | Identified by | Can do |
|---|---|---|
| **Registrant** | Whoever spends the seed UTxO | Mint the asset token once (`Register`) |
| **Attester** | One key in `members` | Open a review (`ProposeAttestation`): one signature suffices |
| **Quorum** | `threshold` distinct keys from `members` | Confirm a pending claim (`QuorumConfirm`); withdraw or revert a claim that is not yet final (`Dispute`) |
| **Anyone** | No signature required | Finalize a confirmed claim once its deadline has passed (`FinalizeTransition`); request the gated financial operation (`RequestFinancialOperation`) |

There is no "asset owner" role with authority over state. Owning the asset in
the legal sense is outside this contract; the contract only knows the quorum.

A note on **Dispute**: in this version the party that can dispute is the same
quorum that confirmed. It is a quorum-controlled reversal, not a challenge
open to an independent third party (for example the asset owner or a lender).
See §8.

## 3. Asset

- **Token:** one NFT under the validator's own policy, asset name
  `token_name`. It never leaves the script address: every spend must re-output
  it, at the same address, with exactly the same `Value`, including lovelace
  (`continuation_matches`).
- **Datum** (`RiftDatum`), inline:

| Field | Meaning | Value at rest |
|---|---|---|
| `asset_id` | Off-chain identifier of the real asset, e.g. `RIFT-HOUSE-001` | fixed at registration |
| `state` | `Active`, `UnderReview` or `Impaired` | `Active` or `Impaired` |
| `evidence_hash` | Reference to the evidence the pending claim relies on | `#""` |
| `requested_state` | State the pending claim asks for | `Active` (sentinel; never a valid request) |
| `confirmed` | Whether the quorum has confirmed the pending claim | `False` |
| `challenge_deadline` | POSIX ms after which the claim may be finalized | `0` |

The last four fields use sentinels instead of `Option`. That is a workaround
for an Aiken v1.1.24 evaluation crash on `None`, documented at the top of
`rift.ak`, not a modelling choice.

### 3.1 What `evidence_hash` is, and what it is not

- **It is** an opaque `ByteArray` chosen by the proposing attester, intended to
  be a content hash (or content-addressed reference such as an IPFS CID) of the
  evidence package: inspection report, photos, signed statements.
- **The validator checks only** that it is non-empty: at proposal time
  (`ProposeAttestation`) and again before confirmation
  (`old_datum.evidence_hash != ""` in `QuorumConfirm`). It does not check its
  length, its format, or that it is a hash at all. The on-chain tests use the
  literal `"ipfs://evidence"`.
- **The chain never sees the evidence.** What the hash buys is a commitment:
  once confirmed, anyone holding the evidence can check it against the hash
  recorded in the transaction history, and the attesters cannot later swap the
  evidence without the mismatch being visible.
- **The hash says nothing about the evidence being true.** Truth is the
  attesters' responsibility. RIFT records who asserted what, when, against
  which evidence, and enforces the consequences.

### 3.2 Deliberately outside Cardano

Photo or document authenticity, damage assessment, valuation, cadastral or
land-registry lookup, insurance, and any AI or LLM judgment. `docs/TOOLS.md`
fixes the boundary for any AI tooling: it may extract, structure and draft a
proposal; it may never confirm an event, sign, or submit.

## 4. Validator: `rift_asset`

One Aiken multivalidator; `mint` and `spend` share its hash, so the policy ID
and the script address are the same hash.

**Parameters** (fixed at deployment; changing any of them yields a different
script):

| Parameter | Type | Role |
|---|---|---|
| `seed_utxo` | `OutputReference` | Must be spent by `Register`; makes the policy one-shot |
| `asset_id` | `ByteArray` | Must match the datum at registration |
| `token_name` | `AssetName` | Name of the asset NFT |
| `members` | `List<VerificationKeyHash>` | Authorized attesters |
| `threshold` | `Int` | Distinct member signatures required for quorum actions |
| `challenge_window` | `Int` (ms) | Added to the confirm time to give the deadline |

Signatures are counted by ContractsLibrary's `members_signed` (Apache-2.0,
`contracts_library/smart_wallet/checks`, v0.2.0). It de-duplicates `members`,
counts each member at most once, ignores non-member signers, and returns
`False` unless `0 < threshold <= |unique members|`. Consequence: a deployment
with an invalid threshold can still register, but no quorum action will ever
succeed on it.

### 4.1 `mint` — `Register`

Succeeds only if, in the same transaction:

1. exactly one token is minted under the policy, named `token_name`, quantity 1;
2. `seed_utxo` is among the inputs;
3. an output at this script's address holds the token, with an inline datum
   where `asset_id` matches the parameter and every other field is at its
   resting `Active` value.

There is no burn branch: the token cannot be destroyed.

### 4.2 `spend` — state transitions

Every branch requires the spent UTxO to hold the asset NFT, and requires
exactly that UTxO to be re-output at the same address, with the same full
`Value` (including lovelace), no reference script, and the datum given below.
Only the fields listed change.

| Redeemer | From | Signatures | Time | Datum after |
|---|---|---|---|---|
| `ProposeAttestation{h, s}` | `state = Active`, `s = Impaired`, `h ≠ ""` | ≥ 1 member | — | `state = UnderReview`, stores `h` and `s` |
| `QuorumConfirm` | `UnderReview`, `confirmed = False`, `evidence_hash ≠ ""` | ≥ `threshold` members | validity upper bound must be finite: `t_up` | `confirmed = True`, `challenge_deadline = t_up + challenge_window` |
| `Dispute` | `UnderReview`, confirmed or not | ≥ `threshold` members | unconfirmed: unrestricted; confirmed: entire validity range before deadline | back to resting `Active` |
| `FinalizeTransition` | `UnderReview`, `confirmed = True` | none | validity lower bound `t_lo ≥ challenge_deadline` | `state = requested_state` (`Impaired`), other fields reset |
| `RequestFinancialOperation` | `state = Active` | none | — | unchanged |

Using the validity **upper** bound for the confirm time means the deadline can
never be set earlier than the real confirmation time; using the **lower**
bound for finalization means it can never be finalized early.

## 5. State machine

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: Register
    ACTIVE --> ACTIVE: RequestFinancialOperation
    ACTIVE --> PROPOSED: ProposeAttestation<br/>1 member, evidence_hash
    state UNDER_REVIEW {
        PROPOSED --> CONFIRMED: QuorumConfirm<br/>threshold members
    }
    PROPOSED --> ACTIVE: Dispute (withdraw)<br/>threshold members
    CONFIRMED --> ACTIVE: Dispute<br/>threshold members
    CONFIRMED --> IMPAIRED: FinalizeTransition<br/>anyone, after deadline
    IMPAIRED --> [*]
```

`PROPOSED` and `CONFIRMED` are both `state = UnderReview`; they differ only
in `confirmed`. From `PROPOSED` the quorum can either confirm the claim or
withdraw it with `Dispute` (the fix for finding F1, §8).

- `IMPAIRED` is terminal in this version: no spend branch accepts it as a
  starting state. `RECOVERED`, `RESOLVED` and
  `DESTROYED_WITH_RESIDUAL_RIGHTS` are named in the design notes and not
  implemented.
- `ACTIVE` and `IMPAIRED` are the resting states; `UNDER_REVIEW` is the only
  state in which `evidence_hash`, `requested_state`, `confirmed` and
  `challenge_deadline` carry meaning.

## 6. Transactions

All transitions have the same shape: spend the asset UTxO with the redeemer
below, produce one continuation output at the script address with the same
value and the new inline datum, and add the listed keys to `required_signers`.
The off-chain builder is `RiftContract.transition` in
`off-chain/src/contract.ts`.

| Transaction | Inputs | Mint | Outputs | Required signers | Validity |
|---|---|---|---|---|---|
| Register | `seed_utxo` | +1 asset NFT | asset UTxO (`Active`) | — | — |
| Propose | asset UTxO | — | asset UTxO (`UnderReview`) | one member | — |
| Confirm | asset UTxO | — | asset UTxO (confirmed, deadline) | `threshold` members | `invalid_hereafter` set |
| Dispute | asset UTxO | — | asset UTxO (`Active`) | `threshold` members | confirmed claims require a finite upper bound |
| Finalize | asset UTxO | — | asset UTxO (`Impaired`) | — | `invalid_before ≥ deadline` |
| Financial operation | asset UTxO | — | asset UTxO (unchanged) | — | — |

## 7. Invariants

Each invariant names the code that enforces it and, where one exists, the
on-chain test in `rift.ak` that exercises it.

1. **Financial gate.** `RequestFinancialOperation` succeeds only if
   `state == Active`. It is therefore rejected in `UnderReview` as well as in
   `Impaired`. Tests: `financial_operation_allowed_when_active`,
   `financial_operation_rejected_when_impaired`.
2. **Uniqueness.** At most one asset NFT exists per deployment: the mint
   requires spending `seed_utxo`, which can be spent only once, and requires a
   quantity of exactly 1. Test: `register_mints_and_locks_active`.
3. **Custody.** The NFT never leaves the script address and the UTxO's full
   `Value`, including lovelace, never changes (`continuation_matches` on every
   spend branch). Tests: `request_financial_operation_rejects_lovelace_drain`,
   `finalize_transition_rejects_lovelace_drain`.
4. **No skipping the quorum.** `Impaired` is reachable only through
   `FinalizeTransition`, which requires `confirmed == True`, which only
   `QuorumConfirm` sets, which requires `threshold` distinct member
   signatures. Test: `quorum_confirm_fails_below_threshold`.
5. **No skipping the window.** Finalization requires the validity lower bound
   to be at or after `challenge_deadline`. Tests:
   `finalize_transition_fails_before_deadline`,
   `finalize_transition_succeeds_after_deadline`.
6. **Evidence is committed before confirmation.** `ProposeAttestation`
   rejects an empty `evidence_hash`, and `QuorumConfirm` checks the stored hash
   again. No branch can change it while under review; it is cleared only on
   exit. Tests: `propose_attestation_rejects_empty_evidence`,
   `quorum_confirm_success`.
7. **Only the modelled transition.** A proposal can only request `Impaired`,
   only from `Active`. Test: `propose_attestation_fails_when_not_active`.
8. **The quorum can withdraw an individual unconfirmed proposal, but cannot
   prevent immediate re-proposals.** `Dispute` needs `threshold` signatures,
   so the proposer alone cannot withdraw the current claim. After withdrawal,
   however, a single member can immediately propose again and re-lock the
   financial gate; the repeat cycle is the open finding R2-2 in §8. Tests for
   one withdrawal: `dispute_withdraws_unconfirmed_proposal`,
   `dispute_unconfirmed_fails_below_threshold`.

## 8. Known limitations and open findings

These are stated here so a reviewer does not have to find them. Each item
includes its evidence scope: evaluator checks do not establish devnet or
preprod behavior.

**Scope (by design for the hackathon):**

- **Core financial gate.** The separate [escrow consumer](credit-gate.md) reads
  the state as a reference input before releasing its deposit. Within the asset
  validator, `RequestFinancialOperation` models the
  precondition only. What is shown is: *an operation admitted while the asset
  is `Active` is rejected once it is `Impaired`*. No lending, collateral or
  mortgage contract exists behind it, and ContractsLibrary has none to reuse.
- **One asset per deployment.** The quorum is pinned as validator parameters,
  not read from a shared Settings contract.
- **Demo quorum is one wallet.** The validator enforces M-of-N. The frontend
  signs with a single connected wallet (it pre-fills that wallet's key hash
  as a member, threshold defaults to 1), so a demo run exercises the quorum
  path with one signer. A real multi-party run needs every quorum
  member's wallet to sign the same transaction; that hand-off is not built.

**Resolved by this change:**

- **R2-1. Lovelace could be drained from a continuation.** `assets.match_assets`
  did not guarantee equality of the complete value. `continuation_matches` now
  compares the input and continuation `Value` directly, including lovelace.
  The two regression tests were observed failing before the fix and pass now:
  `request_financial_operation_rejects_lovelace_drain` and
  `finalize_transition_rejects_lovelace_drain`.
- **R2-3. A proposal could carry empty evidence.** `ProposeAttestation` now
  rejects an empty `evidence_hash`; the regression test
  `propose_attestation_rejects_empty_evidence` was red before the guard and is
  green after it. Non-empty values remain opaque and are not format-validated.

**Partially addressed:**

- **F1. A single unconfirmed proposal could leave the financial gate closed.**
  `Dispute` now accepts unconfirmed claims, so the threshold quorum can withdraw
  an individual proposal (`dispute_withdraws_unconfirmed_proposal` and
  `dispute_unconfirmed_fails_below_threshold`). This does not prevent the same
  member from immediately submitting another proposal; see R2-2 below. If the
  quorum does nothing, the asset still remains under review.

**F2 resolved for this script version.** A confirmed dispute must expire
before the first instant eligible for finalization. An exclusive upper bound
at the deadline is valid. An inclusive upper bound at the deadline, a later
bound, or an unbounded interval is rejected. An unconfirmed proposal can
still be withdrawn by quorum at any time. Previously registered instances
retain the rules of their original policy (R2-6).

**Open findings:**

- **F3. The disputer is the confirmer.** `Dispute` requires the same quorum as
  `QuorumConfirm`; there is no independent challenger.
- **F4. Evidence is not semantically validated.** It must be non-empty at
  proposal and confirmation, but its format, length, content addressing and
  correspondence to real evidence are not checked.
- **F5. `Impaired` is terminal.** There is no recovery path.
- **R2-2. A member can repeatedly re-propose after withdrawal.** An Aiken
  evaluator PoC accepted the sequence “quorum withdraws, same member proposes
  again”; the quorum can withdraw each instance, but each repeat re-locks the
  financial gate. No mitigation was selected. Options include requiring the
  proposal quorum, recording a cooldown, or requiring a proposal bond/penalty.
  These change protocol behavior and the script hash; a cooldown or bond also
  needs an explicit state/economic design. Decide before a production deployment
  or the next contract version.
- **R2-5. The quorum can set a very distant challenge deadline.** The validator
  requires a finite validity upper bound but sets no maximum horizon; an Aiken
  evaluator PoC accepted a deadline about ten years out. Choose and enforce a
  maximum horizon before production use.
- **R2-6. Previously deployed policies remain live after a script update.** A
  new script hash does not retire an older policy or its NFT. Consumers must
  identify an asset by policy ID as well as `asset_id`; no migration or legacy
  policy retirement path exists. Define a migration/consumer cutover before
  upgrading a deployed instance.
- **R2-7. Registration and concurrent-spend hygiene.** The register branch
  checks the payment credential but does not constrain the output's stake
  credential; an Aiken evaluator PoC accepted a registrant-chosen credential.
  Any reward destination depends on that credential being registered and
  delegated. Separately, a permissionless `RequestFinancialOperation` can
  consume the same active UTxO as a concurrently built proposal, making that
  proposal stale; this race was not tested against a chain, and the current
  operation only models a gate rather than moving real financial funds. Decide
  stake policy and test transaction competition before real rewards or a
  financial integration are introduced.

Revisit each open item before production integration or a contract upgrade,
and update this section in the same change that resolves or explicitly rejects
it.
