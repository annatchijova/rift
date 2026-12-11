# RIFT: technical overview

This document is for reviewers who want to know how RIFT is built and what
evidence backs each claim. The short version is in the [README](../README.md);
the normative specification is [`spec/rift.md`](../spec/rift.md). Where this
document and the validator disagree, the validator
(`on-chain/validators/rift.ak`) is what runs, and the disagreement is a bug.

## 1. Design principle

RIFT separates four layers and gives each one a different authority:

```mermaid
flowchart LR
    subgraph OFF["Off-chain: outside Cardano"]
        EV["Evidence<br/>reports, photos, statements<br/>(stored off-chain)"]
        AT["Human attesters<br/>decide what happened"]
        AI["AI / MCP tooling<br/>extracts, drafts, verifies<br/>never signs, never submits"]
    end
    subgraph ON["On-chain: rift_asset validator"]
        DET["Determination rules<br/>who may claim, quorum size,<br/>challenge window"]
        ST["Asset state<br/>ACTIVE / UNDER_REVIEW / IMPAIRED"]
        CON["Consequence<br/>financial operation allowed<br/>iff state is ACTIVE"]
    end
    EV -- "full evidence" --> AT
    AI -. "bounded proposal,<br/>not a determination" .-> AT
    AT -- "signed transactions<br/>+ evidence hash only" --> DET
    DET --> ST --> CON
```

- **Off-chain:** the attesters' determination that an event occurred, and the
  evidence itself. The chain receives only `evidence_hash`, a commitment to the
  evidence, not the evidence and not a judgment of it.
- **On-chain:** who may assert, how many must confirm, how long a claim can be
  disputed, and what a final state blocks. All of it is deterministic.
- **AI tooling** has no signing authority. Its allowed and forbidden actions
  are fixed in [`docs/TOOLS.md`](TOOLS.md).

## 2. Repository architecture

The project follows the `cardano-init` interface contract: components do not
import each other; they meet only through `blueprint/plutus.json` and the root
`.env`.

```mermaid
flowchart TB
    OC["on-chain/<br/>Aiken validator rift.ak"]
    BP[("blueprint/plutus.json<br/>CIP-57 blueprint")]
    OFF["off-chain/<br/>MeshJS: RiftContract, CLI"]
    FE["frontend/<br/>Vite + CIP-30 wallet (Lace)"]
    DN["devnet/<br/>Yaci DevKit"]
    ENV[(".env<br/>CARDANO_NETWORK, INDEXER_URL, ...")]
    CL["ContractsLibrary v0.2.0<br/>members_signed"]

    CL -. "Aiken dependency" .-> OC
    OC -- "aiken build writes" --> BP
    BP -- "bundled at build time" --> OFF
    OFF -- "library import" --> FE
    DN -- "just dev writes" --> ENV
    ENV -- "read at runtime" --> OFF
```

| Directory | Stack | Role |
|---|---|---|
| `on-chain/` | Aiken v1.1.24, Plutus V3 | `rift_asset` multivalidator (mint + spend); produces the blueprint |
| `off-chain/` | TypeScript, MeshJS | `RiftContract` transaction builders, datum codec, CLI |
| `frontend/` | Vite, vanilla TS, CIP-30 | Browser demo against preprod |
| `devnet/` | Yaci DevKit | Throwaway local chain for integration tests |
| `spec/` | Markdown | Specification the code is reviewed against |
| `docs/` | Markdown | This document; AI authority matrix (`TOOLS.md`) |

`rift_asset` is one multivalidator: `mint` and `spend` compile to the same
script, so its policy ID and its script address share one hash
(`off-chain/src/contract.ts`, comment at `getRiftValidators`).

## 3. State machine

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: Register<br/>spends seed UTxO, mints 1 NFT

    ACTIVE --> ACTIVE: RequestFinancialOperation<br/>no signature, datum unchanged
    ACTIVE --> PROPOSED: ProposeAttestation<br/>1 member signs, evidence_hash set

    state UNDER_REVIEW {
        PROPOSED --> CONFIRMED: QuorumConfirm<br/>threshold members sign<br/>deadline = upper bound + window
    }

    PROPOSED --> ACTIVE: Dispute (withdraw)<br/>threshold members sign
    CONFIRMED --> ACTIVE: Dispute<br/>threshold members sign
    CONFIRMED --> IMPAIRED: FinalizeTransition<br/>anyone, lower bound >= deadline

    IMPAIRED --> [*]: terminal in this version
```

`PROPOSED` and `CONFIRMED` are both `state = UnderReview` on-chain; they
differ only in the datum's `confirmed` flag. The financial operation is
rejected in both, as well as in `IMPAIRED`.

## 4. On-chain contract

### 4.1 Parameters

Fixed at deployment. Changing any of them yields a different script hash.

| Parameter | Type | Role |
|---|---|---|
| `seed_utxo` | `OutputReference` | Spent by `Register`; makes the policy one-shot |
| `asset_id` | `ByteArray` | Off-chain identifier, e.g. `RIFT-HOUSE-001` |
| `token_name` | `AssetName` | Name of the asset NFT |
| `members` | `List<VerificationKeyHash>` | Authorized attesters |
| `threshold` | `Int` | Distinct member signatures for quorum actions |
| `challenge_window` | `Int` (ms) | Length of the dispute window |

### 4.2 Datum (`RiftDatum`, inline)

| Field | Type | At rest |
|---|---|---|
| `asset_id` | `ByteArray` | fixed |
| `state` | `Active` / `UnderReview` / `Impaired` | `Active` or `Impaired` |
| `evidence_hash` | `ByteArray` | `#""` |
| `requested_state` | `AssetState` | `Active` |
| `confirmed` | `Bool` | `False` |
| `challenge_deadline` | `Int` (POSIX ms) | `0` |

The last four fields use sentinel values instead of `Option`. The comment at
the top of `rift.ak` records why: on Aiken v1.1.24, in this validator plus the
ContractsLibrary import, an `expect`-cast of a `None` field crashed with a
`HeadList` builtin error, reproduced in MeshJS's evaluator and in a devnet's
Ogmios.

### 4.3 Redeemers

| Redeemer | Precondition | Signers | Time check | Effect |
|---|---|---|---|---|
| `ProposeAttestation{h, s}` | `Active`, `s = Impaired` | ≥ 1 member | — | `UnderReview`, stores `h` and `s` |
| `QuorumConfirm` | `UnderReview`, not confirmed, `h ≠ ""` | ≥ `threshold` | finite upper bound `t` | `confirmed`, `deadline = t + window` |
| `Dispute` | `UnderReview`, confirmed or not | ≥ `threshold` | none | back to resting `Active` |
| `FinalizeTransition` | `UnderReview`, confirmed | none | lower bound ≥ `deadline` | `state = requested_state`, fields reset |
| `RequestFinancialOperation` | `Active` | none | — | datum unchanged |

Every spend branch requires the asset NFT to be re-output to the same address
with the same value, no reference script, and exactly the expected datum
(`continuation_matches`). The NFT therefore never leaves the script, and the
UTxO's value never changes.

**Time:** confirmation uses the transaction's validity *upper* bound, so the
deadline can't be set earlier than the real confirmation time. Finalization
uses the *lower* bound, so a claim can't be finalized early.

### 4.4 Quorum check, reused from ContractsLibrary

Signatures are counted by `members_signed` from ContractsLibrary
(`contracts_library/smart_wallet/checks`, v0.2.0, Apache-2.0). From its
source: it de-duplicates `members`, counts each member at most once whatever
`extra_signatories` contains, ignores non-member signers, and returns `False`
unless `0 < threshold <= |unique members|`. This is the only ContractsLibrary
piece used; [`docs/TOOLS.md`](TOOLS.md) explains why the library's other
primitives (Event-Triggered Assets, Settings, Vesting) do not fit this slice.

## 5. Transaction flow

The full lifecycle. The end-to-end test runs the "no dispute" branch; the
dispute branch is covered by the on-chain unit tests only (§7).

```mermaid
sequenceDiagram
    autonumber
    actor R as Registrant
    actor A as Attester
    actor Q as Quorum
    actor X as Anyone
    participant V as rift_asset validator<br/>(evaluated by the ledger)

    R->>V: Register: spend seed UTxO, mint NFT, datum ACTIVE
    V-->>R: accepted

    X->>V: RequestFinancialOperation
    V-->>X: accepted (state is ACTIVE)

    A->>V: ProposeAttestation(evidence_hash, Impaired), 1 signature
    V-->>A: accepted, state UNDER_REVIEW

    X->>V: RequestFinancialOperation
    V-->>X: rejected (state is not ACTIVE)

    Q->>V: QuorumConfirm, threshold signatures, validity upper bound t
    V-->>Q: accepted, deadline = t + challenge_window

    alt quorum disputes the claim
        Q->>V: Dispute, threshold signatures
        V-->>Q: accepted, state back to ACTIVE
    else window elapses with no dispute
        X->>V: FinalizeTransition, validity lower bound >= deadline
        V-->>X: accepted, state IMPAIRED
        X->>V: RequestFinancialOperation
        V-->>X: rejected (state is IMPAIRED)
    end
```

Every transition has the same transaction shape: one script input (the asset
UTxO), one continuation output with the new inline datum, the required
signers in `required_signers`, and a validity interval where the branch needs
one. Builders live in `RiftContract` (`off-chain/src/contract.ts`); the CLI in
`off-chain/src/cli.ts` exposes `register`, `propose`, `confirm`, `dispute` and
`finalize`.

## 6. Invariants and their evidence

| # | Invariant | Enforced by | Exercised by |
|---|---|---|---|
| 1 | Financial operation succeeds only if `state == Active` | `RequestFinancialOperation` branch | `financial_operation_allowed_when_active`, `financial_operation_rejected_when_impaired`; integration test |
| 2 | One asset NFT per deployment | `mint`: seed UTxO spent, quantity 1 | `register_mints_and_locks_active` |
| 3 | NFT stays at the script, value unchanged | `continuation_matches` | every spend test |
| 4 | `Impaired` only via quorum confirmation | `FinalizeTransition` requires `confirmed`; only `QuorumConfirm` sets it | `quorum_confirm_fails_below_threshold` |
| 5 | No finalization before the deadline | lower-bound check | `finalize_transition_fails_before_deadline`, `..._succeeds_after_deadline` |
| 6 | Evidence committed before confirmation | `QuorumConfirm` rejects empty hash | not covered by a dedicated test |
| 7 | Only `Active → Impaired` can be requested | `ProposeAttestation` checks | `propose_attestation_fails_when_not_active` |
| 8 | One attester can't hold the asset under review against the quorum | `Dispute` accepts unconfirmed claims, needs `threshold` signatures | `dispute_withdraws_unconfirmed_proposal`, `dispute_unconfirmed_fails_below_threshold` |

## 7. Testing

| Suite | Where | What it covers | Command |
|---|---|---|---|
| On-chain unit tests | `on-chain/validators/rift.ak` | 13 tests: every redeemer's success path and the main failure paths (no signer, below threshold, wrong state, before deadline, impaired), plus withdrawal of an unconfirmed proposal | `just test-on-chain` |
| Off-chain unit tests | `off-chain/src/contract.test.ts` | Datum encoding: field order, constructor tags, sentinels | `just test-off-chain` |
| End-to-end | `off-chain/src/contract.integration.test.ts` | Full flow on a Yaci devnet: register, operation admitted, propose, confirm, wait, finalize, operation rejected | `just test-integration` |

Caveats on the evidence:

- **The end-to-end test needs `yaci-devkit`** (`npm install -g
  @bloxbean/yaci-devkit`). Without it, `just test-integration` runs a smoke
  check only and passes, so a green `just test` on a machine without
  `yaci-devkit` does **not** mean the end-to-end flow ran.
- **The end-to-end test uses one wallet** as funder, attester and sole quorum
  member (threshold 1): a single mnemonic signs as a single key. Multi-signer
  thresholds are covered only by the on-chain unit tests, with fabricated
  signatories.
- **Dispute is unit-tested only** (`dispute_reverts_to_active`); the
  end-to-end test takes the finalize branch.

## 8. Configuration and networks

| Variable | Read by | Meaning |
|---|---|---|
| `CARDANO_NETWORK` | all | `preview`, `preprod` (hackathon target) or `mainnet` |
| `INDEXER_URL` | off-chain | Set by `just -f devnet/Justfile dev`; when present, a local devnet is used |
| `BLOCKFROST_PROJECT_ID` | off-chain, frontend | Used when no local devnet is set |
| `DEMETER_API_KEY` | off-chain | Fallback provider when neither of the above is set |
| `RIFT_QUORUM_MEMBERS`, `RIFT_QUORUM_THRESHOLD`, `RIFT_CHALLENGE_WINDOW_MS` | off-chain CLI | Validator parameters for the CLI (`off-chain/.env.example`) |

Provider selection (`off-chain/src/node.ts`): local devnet if `INDEXER_URL` is
set, otherwise Blockfrost, otherwise Demeter. The frontend asks for its
Blockfrost project id in the page or reads it from `frontend/.env.local`; no
key is committed.

```bash
just build                      # on-chain first, so the blueprint exists
just test                       # unit tests + devnet integration
just clean                      # remove artifacts and blueprint/plutus.json
just -f devnet/Justfile dev     # persistent devnet, writes INDEXER_URL to .env
just frontend                   # browser demo
```

## 9. Scope and known limitations

By design for the hackathon:

- **No real financial contract.** `RequestFinancialOperation` models the gate,
  not a lending or mortgage product. What is shown: *an operation admitted
  while `ACTIVE` is rejected once `IMPAIRED`*.
- **One asset per deployment.** The quorum is pinned as validator parameters,
  not read from a shared settings contract.
- **Single-wallet demo quorum.** The validator enforces M-of-N; collecting
  several members' signatures on one transaction is not built.
- **Not implemented:** `RECOVERED`, `RESOLVED`,
  `DESTROYED_WITH_RESIDUAL_RIGHTS`; photo or document authenticity; valuation;
  land-registry integration; insurance.

Findings from reading the validator (details in
[`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)):

- **F1 (resolved).** An unconfirmed proposal by a single attester used to
  have no exit from `UNDER_REVIEW`. `Dispute` now accepts it, so the quorum
  can withdraw it. Residual: if the quorum never acts, the asset stays under
  review; there is no time-based expiry.

Not yet fixed:

- **F2.** `Dispute` checks no time, although its comment says "while the
  challenge window is still open".
- **F3.** The disputing party is the confirming quorum; there is no
  independent challenger.
- **F4.** `evidence_hash` is checked only for non-emptiness.
- **F5.** `IMPAIRED` is terminal.
