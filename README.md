# RIFT

**English** | [Español](README.es.md) | [Technical README](docs/TECHNICAL.md)

[![CI](https://github.com/annatchijova/rift/actions/workflows/ci.yml/badge.svg)](https://github.com/annatchijova/rift/actions/workflows/ci.yml)

**Real-world Integrity & Financial Transitions.** RIFT ties what a financial
operation may do with a tokenized real-world asset (a house, in the demo) to
that asset's verified physical state.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

## Business model

> ## [Read the business model →](docs/BUSINESS_MODEL.md)
>
> **RIFT is a state layer for tokenized real-world assets.** Platforms
> register assets, licensed attesters sign determinations, and lenders read a
> verified state before they act. Proposed revenue: a fee per registered
> asset and per completed determination, shared with the attesters.

| Who | Their problem | What RIFT gives them |
|---|---|---|
| Tokenization platforms | Tokens can't reflect what happens to the asset | An auditable state for every asset |
| Lenders and DeFi protocols | Can't see physical damage | A state their contract checks: no `ACTIVE`, no operation |
| Attesters (inspectors, surveyors) | Reports nobody can act on automatically | Paid signatures with a recorded on-chain effect |
| Investors | Can't see how decisions were made | A public trail of who claimed, with what evidence, who confirmed |

*Proposed model: revenue lines are hypotheses, not yet priced or validated.
Details, risks and the path from demo to product are in the
[business model](docs/BUSINESS_MODEL.md).*

## The idea in 30 seconds

A house is registered on Cardano as a unique token with a state.

1. The house is **`ACTIVE`**. A financial operation on it is accepted.
2. Something happens to it — a fire, an earthquake, illegal occupation,
   damage from armed conflict, or any other physical event. The contract
   does not encode *which* kind of event: it only carries a **hash of the
   evidence** (inspection report, photos, a court or cadastral record,
   whatever fits the case) and a claimed new state. An authorized attester
   submits that claim. The house goes to **`UNDER_REVIEW`**, and the
   financial operation is now refused.
3. One attester is not enough, and neither is an AI saying "the house looks
   destroyed". A **quorum** of attesters must confirm the claim, and then a
   **challenge window** opens. During that window the quorum can dispute the
   claim and send the house back to `ACTIVE`.
4. If the window closes with no dispute, the claim becomes final: the house is
   **`IMPAIRED`**, and the operation that used to be accepted is rejected by
   the smart contract.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE: register the house
    ACTIVE --> UNDER_REVIEW: an attester reports any event (fire, quake,<br/>occupation, war damage...) + evidence hash
    UNDER_REVIEW --> UNDER_REVIEW: quorum confirms, challenge window opens
    UNDER_REVIEW --> ACTIVE: quorum disputes
    UNDER_REVIEW --> IMPAIRED: window closes with no dispute
    note right of ACTIVE: financial operation ALLOWED
    note right of IMPAIRED: financial operation REJECTED
```

**Who decides what:**

| Question | Who answers it |
|---|---|
| Did the event happen (fire, quake, occupation, war damage, ...)? | Human attesters, off-chain |
| How many must agree, and how long can it be disputed? | Rules fixed in the contract |
| Once it's settled, what is no longer allowed? | The Cardano validator, deterministically |

## What this entry shows, and what it doesn't

- **Shown:** an operation accepted while the asset is `ACTIVE` is rejected
  once it is `IMPAIRED`, and the only road to `IMPAIRED` goes through quorum
  confirmation plus an elapsed challenge window. Covered by on-chain unit
  tests and by an end-to-end test against a local devnet.
- A separate [escrow validator](spec/credit-gate.md) releases a deposit to its
  beneficiary using the state NFT as a reference input. The reference stays
  available to other consumers. Lending and mortgages are outside the demo.
- **Demo quorum:** the contract supports M-of-N signers; the web demo signs
  with one wallet, so it runs the quorum with a single signer.
- **Known open issues:** listed in [`spec/rift.md`](spec/rift.md#8-known-limitations-and-open-findings).

## Try it

```bash
just build              # compile the contract and the TypeScript
just test               # all tests; the devnet end-to-end run needs yaci-devkit
just frontend           # web demo against preprod with a Lace wallet
```

The web demo asks for a preprod provider key in the page — a bare Blockfrost
project id, or a full Demeter Blockfrost-port URL (create one at
[console.demeter.run](https://console.demeter.run), network preprod, since
Blockfrost stopped accepting new accounts and closes its preprod API on
2026-12-30). No key is ever hardcoded or stored in the repo.

Lace's own confirmation popup sometimes opens in a separate Chrome window
instead of a floating popup over the page -- if it seems to vanish after
clicking an action button, check for another browser window before retrying.
Submitting several transactions back to back can also surface a
`CannotCreateEvaluationContext: Unknown transaction input` error if Lace's
own UTxO cache has not yet caught up with the previous transaction; waiting a
few seconds (or opening the Lace extension once to force a refresh) and
retrying resolves it. See `spec/rift.md` §8 for the write-up.

## Verify it independently

[`scripts/verify-preprod.mjs`](scripts/verify-preprod.mjs) reads the deployed
asset's state straight from the chain -- no `RiftContract`, no Mesh, no code
from this repository's own library. It talks to a Blockfrost-compatible REST
endpoint and decodes the inline datum's CBOR bytes by hand against the fixed
`RiftDatum` shape in `rift.ak`, so a reviewer does not have to trust this
codebase to know what state the deployed asset is actually in.

```bash
BLOCKFROST_PROJECT_ID=<your preprod key or Demeter URL> node scripts/verify-preprod.mjs \
  --address addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr \
  --unit 68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff652696674486f757365303031 \
  --tx 1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e
```

## Learn more

- [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md): problem, customers,
  revenue hypotheses, risks, and what is needed to go from demo to product.
- [`docs/TECHNICAL.md`](docs/TECHNICAL.md): architecture, contract design,
  transaction flow, tests, configuration.
- [`spec/rift.md`](spec/rift.md): the formal specification: actors, datum,
  redeemers, invariants, limitations.
- [`docs/TOOLS.md`](docs/TOOLS.md): what AI tooling may and may never do in
  RIFT.

## Deployment (preprod)

`RIFT-HOUSE-001` / `RiftHouse001`, registered `Active`:

- Script address: `addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr`
- Policy ID: `68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff6`
- Register transaction: [`1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e`](https://preprod.cardanoscan.io/transaction/1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e)

## Team and credits

Anna Tchijova (solo entry), with assistance from LLMs (Claude, Codex, Junie,
ChatGPT, and Gemini) — see [`docs/AI_ASSISTANCE.md`](docs/AI_ASSISTANCE.md)
for which did what.

Built with [cardano-init](https://github.com/input-output-hk/cardano-init)
(Apache-2.0) and the Smart Wallet/Multisig signature check from
[ContractsLibrary](https://github.com/input-output-hk/contracts-library)
(Apache-2.0, Copyright Input Output (Hong Kong) Ltd.), used only for the
attester quorum. Everything else under `on-chain/validators/` and
`off-chain/src/` is new work for this hackathon.
