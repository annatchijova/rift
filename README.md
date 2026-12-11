# rift

**Real-world Integrity & Financial Transitions.** A protocol that gates financial
operations on a tokenized real-world asset (real estate, for the hackathon demo)
according to its verified material state after an event — not a generalist
marketplace, not an insurance engine, not a speculative token.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

## What it does, in one example

A house is registered on-chain as a unique token. Its state is **`ACTIVE`**,
and while it is `ACTIVE` a financial operation against it is accepted.

A fire damages the house. One authorized attester submits an attestation
carrying the hash of the evidence (inspection report, photos). The asset moves
to **`UNDER_REVIEW`**, and the financial operation is already refused. One
attester, or one AI saying "the house looks destroyed", is not enough to go
further: a quorum of attesters must confirm the claim, and a challenge window
opens during which the quorum can dispute it and return the asset to `ACTIVE`.

If the claim is confirmed and the window closes undisputed, anyone can
finalize it: the asset becomes **`IMPAIRED`**, and the validator now rejects
the same financial operation it accepted before.

```
ACTIVE --propose (1 attester, evidence hash)--> UNDER_REVIEW
UNDER_REVIEW --quorum confirms, window elapses--> IMPAIRED
UNDER_REVIEW (confirmed) --quorum disputes--> ACTIVE
financial operation allowed  <=>  state == ACTIVE
```

The full specification, including what the evidence hash does and does not
mean, is [`spec/rift.md`](spec/rift.md).

## What this entry demonstrates, and what it does not

- **Demonstrated** (unit tests in `on-chain/validators/rift.ak`, and the
  end-to-end flow in `off-chain/src/contract.integration.test.ts`, run against
  a Yaci devnet by `just test-integration`): an operation admitted while
  the asset is `ACTIVE` is rejected once it is `IMPAIRED`, and `IMPAIRED` is
  reachable only through quorum confirmation plus an elapsed challenge window.
- **Not built:** a lending, collateral or mortgage contract.
  `RequestFinancialOperation` models the precondition, not a financial product.
- **Demo quorum:** the validator enforces M-of-N signatures; the frontend
  signs with one connected wallet, so the demo runs the quorum path with a
  single signer. A multi-party run needs each member's wallet to co-sign the
  same transaction.
- **Open findings** are listed in [`spec/rift.md` §8](spec/rift.md#8-known-limitations-and-open-findings),
  including that a single attester's unconfirmed proposal currently has no
  exit from `UNDER_REVIEW`.

A Cardano protocol project, first committed via [cardano-init](https://github.com/input-output-hk/cardano-init)
(Apache-2.0). On-chain and off-chain components are composed from
[ContractsLibrary](https://github.com/input-output-hk/contracts-library) (Apache-2.0,
Copyright Input Output (Hong Kong) Ltd.) — specifically its Smart Wallet/Multisig
building block, used here only for the attester quorum's authorization. Everything
under `on-chain/validators/` and `off-chain/src/` that is not an imported
ContractsLibrary module is new work written for this hackathon.

## Team

Anna Tchijova (solo entry).

## Architecture

```
rift/
├── Justfile                    # Task orchestration
├── AGENTS.md                   # Guidance for AI coding agents (CLAUDE.md imports it)
├── on-chain/                   # Aiken
├── off-chain/                  # MeshJS (TypeScript)
├── devnet/                     # Yaci DevKit (TypeScript)
├── frontend/                   # Vite + vanilla TS, CIP-30 wallet (Lace)
├── blueprint/                  # CIP-57 Plutus blueprint (drop or build plutus.json here)
├── spec/                       # Protocol specification (plain Markdown)
├── docs/TOOLS.md                # Authority matrix: what an LLM/MCP agent may and may never do
└── README.md
```

## Deployment (preprod)

Script addresses and policy IDs will be listed here once deployed. See
[`docs/TOOLS.md`](docs/TOOLS.md) for the scope this hackathon entry commits to
(one complete vertical flow: `ACTIVE -> UNDER_REVIEW -> IMPAIRED`, with a
financial operation rejected once the asset is `IMPAIRED`) and why
ContractsLibrary's Smart Wallet/Multisig is the only piece of it reused here.

## Quick Start

```bash
just build    # Build all components (on-chain first, so the blueprint exists)
just test     # Build the blueprint, then run every component's tests in order
just clean    # Remove build artifacts
```

## Development

`build`, `test`, and `clean` run from the top level. Some components also expose a long-running `dev` — a watch mode, a local devnet, or a REPL. Not every component has one (it's optional), so check with `just -f <dir>/Justfile --list` and run it directly, e.g. `just -f <dir>/Justfile dev`.

When a component provisions a local devnet, its `dev` writes the connection details into `.env` and the off-chain component connects to it automatically; with no local devnet it falls back to Demeter's Blockfrost-compatible API (needs `DEMETER_API_KEY`). You never wire this by hand — it follows the presence of `INDEXER_URL` in `.env`.

## On-chain: Aiken

The `on-chain/` directory contains the smart contract logic written in Aiken.

```bash
just build-on-chain
just test-on-chain
```

## Off-chain: MeshJS

The `off-chain/` directory contains the transaction building and submission logic written in TypeScript.

```bash
just build-off-chain
just test-off-chain
```

## Devnet: Yaci DevKit

The `devnet/` directory runs a local throwaway chain via Yaci DevKit. `just test-integration` spins it up, runs an integration smoke test, and tears it down; `just -f devnet/Justfile dev` starts a persistent devnet that off-chain components connect to automatically (via `.env`).

```bash
just test-integration
```

## Frontend: Vite + a CIP-30 wallet

The `frontend/` directory is a minimal page that connects a real wallet
(Lace) in the browser and drives the asset state machine against preprod —
register, propose an attestation, confirm, dispute, finalize, and attempt a
financial operation. Runs with a single command:

```bash
just frontend
```

Then open the printed `localhost` URL, paste a Blockfrost preprod project id
(or pre-fill it via `frontend/.env.local`, see `frontend/.env.example`) into
the page, and connect Lace. No key is ever hardcoded — the page always asks
for one, satisfying the "externally provided preprod provider key" rule.

## Network

The active network is controlled by a single variable — `CARDANO_NETWORK` in [`.env`](.env) — which every component reads at runtime. This project targets **preprod** (the Cardano DevX Hackathon 2026 official rules require validators deployed there):

```bash
CARDANO_NETWORK=preprod
```
To target a different network, edit that one line to `preview`, `preprod`, or `mainnet` and re-run your component's `just` task. Public networks also require either a [Blockfrost](https://blockfrost.io) project id (`BLOCKFROST_PROJECT_ID`, the frontend's own way in and the CLI's preferred one) or a [Demeter](https://demeter.run) API key (`DEMETER_API_KEY`) for that network — set one alongside `CARDANO_NETWORK` in `.env`/`.env.local`. See `off-chain/.env.example`.
