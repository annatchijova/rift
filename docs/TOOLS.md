# RIFT — Tool inventory and authority matrix

This document is written before any MCP or agent code exists. It fixes the boundary
first, deliberately, following the same discipline VÉRTICE used for supplier payments:

> AI investigates. Code decides. A human signs. The chain leaves the proof.

RIFT adapts this to real-world-asset state gating instead of payments. The chain never
determines that a real-world event occurred — it enforces consequences once an
authorized quorum says it did.

## The four planes (ZAYNOR capability-plane rule, adopted verbatim)

```
Read-only research MCP
        |
deterministic engine
        |
bounded intent
        |
human attester quorum / authorized executor
```

Read, memory, audit and authority capabilities do not mix in one MCP. The LLM is never
a determination authority.

## Layer responsibilities

| Layer | Responsibility | Who/what acts |
|---|---|---|
| Evidence | Immutable reference and provenance (document hash, extraction, source) | LLM (investigate), MCP (hash, store reference) |
| Determination | Who may assert what, with what quorum, under what challenge window | Human attesters, multisig (ContractsLibrary Smart Wallet) |
| State | Explicit asset state transition (`ACTIVE` -> `UNDER_REVIEW` -> `IMPAIRED`/`RECOVERED`/`DESTROYED_WITH_RESIDUAL_RIGHTS`) | On-chain validator only |
| Consequence | Financial operations permitted or rejected against the current state | On-chain validator only |

## What the LLM/MCP may do

- Extract evidence from submitted documents (hash them, structure claimed facts,
  record provenance).
- Detect missing requirements and contradictions in a claim (e.g. "missing licensed
  inspector signature").
- Draft a structured, **bounded** attestation proposal — an intention to be evaluated,
  never a conclusion.
- Read chain state and independently re-derive a claimed transition from raw events,
  the same way VÉRTICE's `verify_payment` re-derives a payment verdict from
  `Transfer` + `PaymentExecuted` instead of trusting a claim at face value.
- Narrate an already-sealed, already-executed state transition for a frontend or a
  pitch, as side text that cannot alter the sealed result.

## What the LLM/MCP may never do

- Confirm that a real-world event occurred.
- Sign, co-sign, or hold any credential used in the attester quorum.
- Submit a state transition to the chain.
- Treat an unverified extraction (OCR, a photo, a scraped article) as ground truth.
- Bypass the challenge window or the quorum threshold for any reason, including a
  high-confidence model output.

## MCP tool table

| Tool | Input | Output | Can sign / submit |
|---|---|---|---:|
| `get_asset_registry` | none | Registered assets and current on-chain state | No |
| `get_quorum_policy` | `asset_id` | Authorized attesters, quorum size, challenge window length | No |
| `list_pending_attestations` | `asset_id` (optional) | Attestation proposals awaiting quorum signatures | No |
| `create_attestation_proposal` | evidence documents + claimed event | Structured draft (schema below) | No |
| `verify_state_transition` | `asset_id`, claimed transition | Re-derives the actual on-chain state from raw events; `VERIFIED` / `NOT_VERIFIED` / `INSUFFICIENT_EVIDENCE` | No |

Deliberately absent, same as VÉRTICE:

- No `confirm_real_world_event`.
- No `sign_attestation`.
- No `submit_transition`.
- No tool holds or receives a private key or quorum credential.
- No tool can modify the quorum policy or the authorized-attester list.

## `create_attestation_proposal` output shape

The proposal states a requested transition to be evaluated — not a determination
already made:

```json
{
  "asset_id": "RIFT-HOUSE-001",
  "claimed_event": "STRUCTURAL_DAMAGE",
  "evidence": [
    {
      "document_hash": "...",
      "extracted_claims": ["..."],
      "provenance": "..."
    }
  ],
  "missing_requirements": ["licensed_inspector_signature"],
  "contradictions": [],
  "requested_transition": {
    "from": "ACTIVE",
    "to": "IMPAIRED"
  }
}
```

`requested_transition` means "this is the intent to be evaluated by the quorum",
never "the model determined this is correct".

## Authority flow

```mermaid
sequenceDiagram
    participant L as LLM
    participant M as MCP (read-only)
    participant E as On-chain validator (state machine)
    participant Q as Attester quorum (multisig)
    participant C as Chain

    L->>M: investigate evidence, extract claims
    M-->>L: structured observations (untrusted)
    L->>M: create_attestation_proposal
    M-->>L: bounded intent (not a determination)
    L->>Q: present proposal, evidence hash, missing requirements
    Q->>C: sign + submit the attestation (their own wallets)
    C->>E: validator checks schema, hashes, signatures, roles, quorum, allowed transition
    E-->>C: state transition executed, or rejected
    C-->>M: raw events (source of truth)
    M-->>L: verify_state_transition reads C independently
```

## Why ContractsLibrary's Smart Wallet/Multisig, and only that

ContractsLibrary's CIP-113 "Event-Triggered Assets" primitive looked, from the
hackathon's own kickoff deck, like it might cover RIFT's oracle/determination gap. It
does not: its "event" is a scheduled time step (a bond coupon claim), not an external
attestation. Confirmed by reading `docs/event-triggered-assets/spec.md` and the
catalog tracker (issue #16) directly: "Oracle Feed Publishing" and "Uniform Oracle
Consumption API" are both unexplored `Candidate` status, and "Lending" and "Escrow"
are `Candidate` too. There is no oracle or determination primitive to lean on.

What ContractsLibrary does give RIFT, honestly: Smart Wallet/Multisig for the
attester quorum's authorization layer, and Settings for quorum configuration — both
`In progress`, both genuinely reusable. Vesting is not used: no part of the single
`ACTIVE -> IMPAIRED` vertical slice this hackathon builds has a vesting schedule, and
it will not be added decoratively.

## Scope discipline

The hackathon entry builds exactly one complete vertical flow:

```
ACTIVE -> (attestation proposed, evidence hashed) -> UNDER_REVIEW
       -> (quorum signs within challenge window) -> IMPAIRED
       -> (validator rejects a financial operation that was previously valid)
```

No photo-authenticity analysis, no cadastral integration, no insurance, no automated
valuation, no `RECOVERED`/`DESTROYED_WITH_RESIDUAL_RIGHTS` branch — those are future
work, named as such, not silently assumed solved.
