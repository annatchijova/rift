# RIFT: asset state machine

**Status:** describes what `on-chain/validators/rift.ak` enforces at the commit
this file lands in. Where the code and this document disagree, the code is
what runs; the disagreement is a bug to be reported, not resolved silently.
Every rule below cites the validator branch that enforces it.

## 1. What RIFT is, in one paragraph

RIFT registers one real-world asset (in the demo, a house) as a unique token
whose datum carries the asset's **material state**. A set of authorized
attesters can claim that the asset's state changed, confirm that claim by
quorum, and let a challenge window run. Once the deadline passes, anyone can
finalize the claim. After finalization, the validator rejects operations that
require a healthy asset.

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
| **Attester quorum** | `threshold` distinct keys from `members` | Confirm a pending claim (`QuorumConfirm`); withdraw an unconfirmed claim (`Dispute`) |
| **Challenger quorum** | `challenge_threshold` distinct keys from `challengers` | Dispute a confirmed claim before its challenge deadline (`Dispute`) |
| **Anyone** | No signature required | Finalize a confirmed claim once its deadline has passed (`FinalizeTransition`); request the gated financial operation (`RequestFinancialOperation`) |

There is no "asset owner" role with authority over state. Owning the asset in
the legal sense is outside this contract; the contract only knows the quorum.

A confirmed claim can be disputed only by the separately configured challenger
quorum before its deadline. Withdrawing an unconfirmed proposal remains an
attester-quorum action. Neither role proves that the underlying evidence is
true, and the validator does not check that the two key sets are disjoint —
their independence is a deployment choice, not a protocol guarantee (§8, F3).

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

### 3.1 Evidence references

- **It is** an opaque `ByteArray` chosen by the proposing attester, intended to
  be a content hash (or content-addressed reference such as an IPFS CID) of the
  evidence package: inspection report, photos, signed statements.
- **The validator checks only** that it is non-empty: at proposal time
  (`ProposeAttestation`) and again before confirmation
  (`old_datum.evidence_hash != ""` in `QuorumConfirm`). It does not check its
  length, its format, or that it is a hash at all. The on-chain tests use the
  literal `"ipfs://evidence"`.
- **The chain records the reference bytes.** If attesters supply a recognized
  content digest, a verifier who has the evidence and knows the format can
  recompute the digest and compare it with the bytes in transaction history.
  That check establishes a match to the referenced bytes. The attesters are
  responsible for the accuracy of the underlying claim.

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
| `challengers` | `List<VerificationKeyHash>` | Keys authorized to dispute confirmed claims. Intended to be disjoint from `members`; not checked by the validator (§8, F3) |
| `challenge_threshold` | `Int` | Distinct challenger signatures required to dispute a confirmed claim |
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

**Resolved in the second audit round:**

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

**F3 partially addressed; independence is configured, not enforced.**
`rift_asset` takes two parameters, `challengers: List<VerificationKeyHash>`
and `challenge_threshold: Int`, intended to be disjoint from
`members`/`threshold`. `Dispute` branches on `old_datum.confirmed`:
withdrawing an *unconfirmed* proposal is still a `members`/`threshold`
decision (nothing has been attested to yet), but disputing a *confirmed*
claim requires
`members_signed(challengers, challenge_threshold, self.extra_signatories)`
instead of reusing `members`/`threshold`. Confirm and
dispute-of-a-confirmed-claim therefore no longer share an authorization
*rule*. Two regression tests cover that much:
`dispute_confirmed_fails_for_members_quorum` (full `members` quorum
signatures on a confirmed claim, zero `challengers` among them, must fail)
and `dispute_confirmed_fails_below_challenge_threshold` (a single challenger
alone, below `challenge_threshold`, must fail). Withdrawing an unconfirmed
proposal is unaffected and still covered by
`dispute_withdraws_unconfirmed_proposal` /
`dispute_unconfirmed_fails_below_threshold`.

**What is not enforced.** The validator never checks that `challengers` and
`members` are disjoint. Both are parameters chosen by whoever compiles the
script, so an instance can be deployed with the same keys in both, and then
the quorum that confirmed a claim can reverse it on its own — the authority
collapse F3 was raised about. The two regression tests above pass only
because the test fixture's `test_challengers` happens to be disjoint from
`test_members`; they establish that the branch reads a different list, not
that the lists differ. `dispute_confirmed_succeeds_when_challengers_overlap_members`
deploys the overlapping configuration and demonstrates the reversal. It
passes, deliberately: it asserts what the validator does today, so it turns
red the day disjointness is enforced on-chain.

Independence of challengers is therefore a property of a deployment's
configuration and of whatever accountability binds the people holding those
keys — not a property this protocol guarantees. Enforcing disjointness in
the validator is the correct fix and changes the script hash, retiring the
deployed instances in §8.3–8.4; the decision is open, not taken. Raised by
Kimi in adversarial review, round 3 (`docs/RED_TEAM_ROUNDS.md`).

**Open findings:**

- **F4. Evidence references are opaque.** The validator requires a non-empty
  value at proposal and confirmation. Evidence verification by consumers
  requires an agreed format and independently checked content (see §3.1).
- **F5. `Impaired` is terminal in the demo.** Any recovery transition needs a
  separate decision on who can authorize it and under which conditions.
- **F6. No automatic timeout if the quorum never acts.** `QuorumConfirm`
  requires `threshold` signatures; so does `Dispute`, including to withdraw
  an unconfirmed proposal. If the quorum never reaches threshold for
  either, the asset stays `UnderReview` (financial operations refused)
  indefinitely, with no abstain/expiry path back to `Active`. Raised by an
  external reviewer; confirmed by reading the validator, not yet
  exercised by a test.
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

Revisit the open findings before production integration or a contract upgrade.
Record each resolution and accepted limitation in this section.

### 8.1 Consumer cutover for an existing asset

The CLI and browser derive the script address and the full native asset unit
from the bundled blueprint and deployment parameters. Both look up that unit
at the derived address. The off-chain test
`looks up assets by the full unit across policies` checks this lookup with
the same logical ID and token name under two synthetic policies.

1. Record each existing deployment's network, policy ID, hex token name,
   script address, logical `asset_id`, and original blueprint and parameters.
   Pin the network and full unit in consumer records. Keep `asset_id` as a
   business identifier and verify it against the datum when reconciling state.
2. Before opening a successor instance, reconcile the current datum and any
   in-flight claim against the original deployment. Obtain an explicit cutover
   decision that names the authoritative unit and explains how to account for
   the existing state. Registration on the successor always begins at `Active`.
3. Check the expected unit and datum on the intended network before updating
   consumers. Continue reading the original unit with a client or blueprint
   pinned to that deployment until cutover. If the configured unit is absent,
   surface that status and keep lookup scoped to the configured policy.

The cutover changes what the consumer follows. The original NFT remains live
under the validator that governed its registration.

### 8.2 Follow-up verification on 2026-12-11

The follow-up started from `0ab88e5`. The observed checks were as follows.

- Aiken v1.1.24 passed all 16 tests. Building reproduced both committed
  blueprints byte for byte with zero errors and zero warnings.
- The off-chain suite passed five offline tests, including the policy-scoped
  lookup test. An explicit TypeScript check also covered the test file.
- An ephemeral Yaci DevKit 0.12.0 run passed the smoke test and all six
  off-chain tests, including the full asset lifecycle. The test confirmed
  finalization in transaction
  `ea87b1567f4ca55ec090517afbf80868ac2e4a798e65b224be556f49ec1aecd0`
  on the local chain. Teardown completed successfully.
- The devnet run used a temporary copy of the repository lifecycle script
  with isolated state and alternate ports. Its admin API was on port 18000
  and its indexer on port 18080. The original connection configuration stayed
  available to the concurrent engineering session.
- Off-chain and frontend builds passed. Frontend output included dependency
  annotation warnings, a dependency `eval` warning, and a bundle-size warning.

The lifecycle test covers the existing normal entry points. Late-dispute
ordering, repeated re-proposals, distant deadlines, stake rewards, and
concurrent transaction ordering still need their own current-version evidence
before the respective findings can be closed. Preprod verification is pending.
R2-6 still requires a deployment-specific cutover decision.

Skills applied were `git-discipline`, `abductive-engineering`,
`audit-before-patch`, `invariant-hunting`, `live-contract-compatibility`,
`surgical-patcher`, and Cardano's `query-chain` and `setup-devnet`.
An independent agent reviewed the proposed consumer-isolation coverage and
the finding dispositions before implementation.

### 8.3 Live preprod run on 2026-12-11

Register, a financial operation while `Active`, `ProposeAttestation`, and
`QuorumConfirm` were executed from the browser demo against real preprod,
each independently re-verified against the ledger (not the frontend's own
report) via `scripts/verify-preprod.mjs`:

- Register: `1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e`
- Financial operation (accepted, `Active`):
  `f493ee2d961c99ec35d8b207fb0071a1be6f96f591e8bfd01d0e7f9c40008fb9`
- Propose attestation:
  `d0cfaa142d71264b0920918196fbae6291d8c890e46d97eb0738d71f14803546`
- Quorum confirm:
  `21a053cc2815f3581ca3ef2d6855d250bbaa96ed1b21e88aef30b22d85173bba`

Decoding the live inline datum after `QuorumConfirm` independently confirms
`state=UnderReview`, `confirmed=true`, `requested_state=Impaired`, matching
the frontend's own report. `Finalize` (to `Impaired`) and the subsequent
rejected financial operation, plus the credit gate's `Active`-only release,
are pending the one-hour challenge window elapsing.

**New finding during this run, not previously observed on devnet:** sending
several transactions from the same wallet in quick succession against
preprod can surface `CannotCreateEvaluationContext: Unknown transaction
input (missing from UTxO set)` from Ogmios. Root cause: Lace's own CIP-30
`getUtxos()` response lagged behind a UTxO it had itself just spent as a fee
input in the immediately preceding transaction, so Mesh's coin selection
re-offered an already-spent UTxO. This is a wallet-side cache lag, not an
indexer lag (the earlier R2-class races were indexer-side) and not a
contract defect -- it resolved by waiting, or by opening the Lace extension
once to force it to resync, then retrying. Documented in both READMEs'
"Try it" sections.

### 8.4 Full preprod lifecycle on a short-window instance (2026-12-11)

A second instance (`RIFT-HOUSE-DEMO`, `RiftHouseDemo`, 90s challenge window)
completed the entire lifecycle on preprod, including the credit gate, each
transaction independently re-verified against the ledger with
`scripts/verify-preprod.mjs`:

| Step | Tx hash |
|---|---|
| Register | `98345f2717658fcf835433efe681d131941c40d410c07856becb5f1b54c41b02` |
| Deposit escrow | `aa62ec160401fa6dbb859feb1a70785dfdb2cee825905d93f914e1799a467f90` |
| Release escrow (`Active`, accepted) | `1d424e9be36cf51d8a68c8653b4515bec747f5e19ababdcecd350503d93bcd5b` |
| Propose attestation | `ff4c93c5bf0eb98727cf3ad006d3f2dd48837e4f5a88e2a0fd8b5f59be3d75df` |
| Quorum confirm | `aaa0518782c60b9cb3cee46106131f5b17529ce07463efe6b5ad211dee3568c7` |
| Finalize transition (-> `Impaired`) | `8ac62c3048efcdd055512c37bc9af42efc8a37e01136535a483a7d9c4d0e4b23` |
| Deposit escrow (second) | `85bbf6858a4811ae1ac4205e8db5419c2f288e624e9df3e515820a6f5ab5e235` |
| Release escrow (`Impaired`, rejected) | no tx hash -- rejected by Ogmios at script evaluation, `EvaluationFailure` with an empty `ScriptFailures` (the validator's `and { ... }` returned `False` on the `state == Active` check, with no trace attached) |

An earlier `quorum confirm` attempt (`eb035ea165fd6a53ebed57e4ebf789fcd60213d490e53ef7935aad1a6e2cd63b`) was reported
"submitted" by the frontend but never landed in a block and is absent from
the chain; it is **not** part of this instance's real history. Root cause:
the same Lace UTxO-cache lag as above, this time surfacing after submission
instead of at build time. **Lesson: "submitted" is not "confirmed" --
always re-poll the chain by tx hash before treating a reported hash as
real.** `scripts/verify-preprod.mjs` exists partly for this reason.

### 8.5 A dev-server build-drift finding on the main instance

The first instance (`RIFT-HOUSE-001`, the one in the README's "Deployment"
section, 1-hour window) completed Register, a financial operation, Propose
and Quorum Confirm on preprod. Attempting to continue it (Finalize) from a
freshly restarted frontend failed with "No asset UTxO found", because the
freshly restarted dev server recomputed a *different* script address and
policy ID for the exact same validator parameters.

Root cause, confirmed by three independent derivations (Mesh's
`applyParamsToScript`, a hand-built CBOR encoding fed to `aiken blueprint
apply`, and a byte-level diff against the real on-chain script fetched via
Blockfrost): the frontend session that performed Register (on a dev server
that had been running since before commit `aeb1ba7`, the F2 fix) held a
*stale* bundled build of the `rift_asset` validator -- compiled from the
validator source as it existed **before** that fix changed its bytecode.
Every action against that instance stayed internally consistent because it
kept using the same stale server throughout. Restarting the frontend (done
to pick up the credit-gate UI, unrelated to this instance) loaded a fresh
build from current `HEAD`, which no longer reproduces that instance's real
on-chain script hash -- the deployed bytecode and the committed source have
quietly diverged. The real on-chain script is 19 bytes larger than what
`HEAD` compiles today, consistent with the F2 fix's added window check.

This is a real, reproducible class of bug: **a long-running dev server can
silently serve on-chain-validator code that has drifted from the repository
it was started from, with no error, for as long as every action against a
given deployed instance keeps using that same stale server.** The drift
only surfaces when the server is restarted (or a second, fresh client tries
to interact with the same instance) and the freshly-built script no longer
matches what was actually deployed. `RIFT-HOUSE-001` is left at
`UnderReview` (`confirmed=true`), independently verified; finishing its
lifecycle from current `HEAD` would require rebuilding the on-chain
component from commit `0ab88e5` (the revision before the F2 fix) to recover
the exact bytecode its policy was parameterized against -- not attempted
here, in favor of the fully-completed second instance in §8.4.
