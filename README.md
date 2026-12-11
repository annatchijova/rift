# rift

**Real-world Integrity & Financial Transitions.** A protocol that gates financial
operations on a tokenized real-world asset (real estate, for the hackathon demo)
according to its verified material state after an event — not a generalist
marketplace, not an insurance engine, not a speculative token.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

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

When a component provisions a local devnet, its `dev` writes the connection details into `.env` and the off-chain component connects to it automatically; with no local devnet it falls back to `BLOCKFROST_PROJECT_ID` (see `off-chain/.env.example` — a Demeter Blockfrost-port URL works there too). You never wire this by hand — it follows the presence of `INDEXER_URL` in `.env`.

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

Then open the printed `localhost` URL, paste a preprod provider key into the
page (a bare Blockfrost project id, or a full Demeter Blockfrost-port URL —
create one at [console.demeter.run](https://console.demeter.run), network
preprod, since Blockfrost stopped accepting new accounts and closes its
preprod API on 2026-12-30; optionally pre-fill it via `frontend/.env.local`,
see `frontend/.env.example`), and connect Lace. No key is ever hardcoded —
the page always asks for one, satisfying the "externally provided preprod
provider key" rule.

## Network

The active network is controlled by a single variable — `CARDANO_NETWORK` in [`.env`](.env) — which every component reads at runtime. This project targets **preprod** (the Cardano DevX Hackathon 2026 official rules require validators deployed there):

```bash
CARDANO_NETWORK=preprod
```
To target a different network, edit that one line to `preview`, `preprod`, or `mainnet` and re-run your component's `just` task. Public networks also require `BLOCKFROST_PROJECT_ID` for that network — either a [Blockfrost](https://blockfrost.io) project id (only works with a pre-existing account; Blockfrost stopped accepting new ones and closes its preprod API on 2026-12-30) or a full [Demeter](https://demeter.run) Blockfrost-port URL, set alongside `CARDANO_NETWORK` in `.env`/`.env.local`. See `off-chain/.env.example`.
