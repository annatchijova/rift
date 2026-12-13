# RIFT

<p align="center"><img src="visual/Logotipo%20RIFT%20con%20corte%20dorado.png" width="280" alt="RIFT logo"></p>

**English** | [Español](README.es.md) | [Technical README](docs/TECHNICAL.md) | [Technical README en español](docs/TECHNICAL.es.md)

[![CI](https://github.com/annatchijova/rift/actions/workflows/ci.yml/badge.svg)](https://github.com/annatchijova/rift/actions/workflows/ci.yml)

**The building burned down. Its token is still trading.**

> One house. Two withdrawals.<br>
> Two different outcomes.<br>
> The same smart contract. The same property. A different asset state.

What happens when a real-world asset stops being what its token represents?
RIFT lets financial protocols enforce an independently authorized change in
a real-world asset's condition. Financial protocols can check whether an
asset is `ACTIVE` before they act, and the validator blocks the operation
the moment an attester's claim puts the asset under review -- not only once
it is confirmed.

[Execution evidence](https://rift-beta-lac.vercel.app/#execution-evidence) · [Demo](https://rift-beta-lac.vercel.app/app.html) · [Verifier](https://rift-beta-lac.vercel.app/verify.html) · [Business model](docs/BUSINESS_MODEL.md) · [FAQ](https://rift-beta-lac.vercel.app/faq.html)

**Reading this with a model?** The 64 adversarial questions and their answers
are plain Markdown, not just a web page: [`docs/FAQ_ADVERSARIALES.md`](docs/FAQ_ADVERSARIALES.md)
in this repository, or [`/docs/faq.en.md`](https://rift-beta-lac.vercel.app/docs/faq.en.md)
and [`/docs/faq.es.md`](https://rift-beta-lac.vercel.app/docs/faq.es.md) from
the site. Same content as the FAQ page, generated from the same source, with
every link absolute so the file stands on its own.

The site is published in English and Spanish; the Spanish version lives under [`/es/`](https://rift-beta-lac.vercel.app/es/index.html) and every page links its counterpart from the navigation.

On preprod, the first withdrawal released the deposit. Once the house reached `IMPAIRED`, the same contract rejected the second withdrawal during evaluation.

[![The two preprod withdrawal attempts](visual/escrow-replay.png)](https://rift-beta-lac.vercel.app/#execution-evidence)

## Real preprod run, captured live (2026-12-13)

Both of us drove this one end to end on the hosted frontend -- Anna
confirming every transaction in her own Lace wallet, screenshots pulled from
both of our screens. Full stage-by-stage breakdown with transaction hashes is
on the site: [execution evidence](https://rift-beta-lac.vercel.app/#execution-evidence).
All screenshots below: [full gallery](https://rift-beta-lac.vercel.app/gallery.html).

<table>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/wallet-connected.png" alt="Lace wallet connected to the live frontend, address and balance visible"><p align="center">Wallet connected</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/lace-confirm-register.png" alt="Lace asking to confirm the register transaction, fee and collateral shown"><p align="center">Lace confirmation popup</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/finalize-impaired-house002.png" alt="RIFT-HOUSE-002 finalize transition confirmed, state now Impaired"><p align="center">Finalize &rarr; Impaired</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/cardanoscan-tx-history.png" alt="Independent confirmation of the wallet's transaction history on Cardanoscan"><p align="center">Independent confirmation</p></td>
</tr>
</table>

The name stands for **Real-world Integrity & Financial Transitions**.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

## Business model

> ## [Read the business model research PDF →](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)

> ## [Read the business model →](docs/BUSINESS_MODEL.md)
>
> **RIFT is infrastructure for managing risk on tokenized real-world assets.**
> The buyer is a tokenization platform's risk, operations or product lead:
> their tokens lose credibility the moment the underlying asset changes and
> the token doesn't. Licensed attesters sign determinations, and lenders read
> a verified state before they act. Proposed revenue: a fee per registered
> asset and per completed determination, shared with the attesters.

| Who | Their problem | What RIFT gives them |
|---|---|---|
| **Tokenization platforms -- the buyer** | Tokens can't reflect what happens to the asset | An auditable state for every asset |
| Lenders and DeFi protocols | Can't see physical damage | A state their contract checks: no `ACTIVE`, no operation |
| Attesters (inspectors, surveyors) | Reports nobody can act on automatically | Paid signatures with a recorded on-chain effect |
| Investors | Can't see how decisions were made | A public trail of who claimed, with what evidence, who confirmed |

*Proposed model: revenue lines are hypotheses, not yet priced or validated.
Details, risks and the path from demo to product are in the
[business model](docs/BUSINESS_MODEL.md), checked against
[market research](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)
with a verdict and a dated, sourced figure for every hypothesis.*

### Why use RIFT instead of doing it manually?

A platform can coordinate inspections and asset status by email, spreadsheets
and a private dashboard. That becomes expensive and ambiguous when lenders,
investors, inspectors and other protocols need the same answer. RIFT provides
one attributable state, an evidence commitment, quorum rules, an independent
verification path and a deterministic consequence that a consumer contract can
check. It does not replace the platform's tokenization or decide physical
truth; it removes the need for every counterparty to reconcile the platform's
private version by hand.

The buyer is therefore not paying to read a public datum. The proposed service
is the operation around it: asset onboarding, professional availability,
dispatch, monitoring, alerts and integrations. The current availability layer
is a deterministic prototype; a staffed network and measurable savings against
manual coordination are the next commercial validation step.

The state is public. A real-estate platform could pay for inspection coordination, alerts and integration support. For illustration, 1,000 assets at USD 2 per month would generate USD 24,000 in gross annual revenue. Pricing, costs and demand still need validation.

RIFT is not limited to real estate. The same state-and-consequence layer can support tokenized grain, infrastructure, equipment and other physical assets whose condition affects financial eligibility. Agriculture is a particularly fertile expansion path: incidents can affect many assets at once and create urgent demand for qualified regional inspectors. See [use cases and expansion paths](docs/USE_CASES.md).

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
   **challenge window** opens. In the current validator, a separate challenger quorum can dispute the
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
    UNDER_REVIEW --> ACTIVE: challengers dispute the confirmed claim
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

## Three layers, not one feature

| Layer | What it demonstrates | Status |
|---|---|---|
| **RIFT protocol** | A real-world asset's physical state can have deterministic financial consequences on-chain | Implemented: on-chain state machine, escrow, live preprod demo |
| **Independent verifier** | Nobody has to trust RIFT's own UI or SDK to check that state | Implemented: CLI (`scripts/verify-preprod.mjs`) and `/verify.html`, zero shared code with the app |
| **Attester availability** | Qualified professionals are actually reachable to produce a determination, even under load | In development: deterministic off-chain prototype |

RIFT verifies the asset state. The availability service helps ensure that
qualified professionals are actually there to update it.

**The question the availability layer answers:** quorum authorization
solves *who may* confirm a determination; it says nothing about what
happens when a flood hits 300 properties in one region at once and every
primary attester is already busy. [`spec/attester-availability.md`](spec/attester-availability.md)
designs a regional dispatch layer around that: primary and relief
professionals hold staffed shifts, incidents get offered with an
acknowledgment deadline, unanswered offers escalate to relief, and standby
pay (for holding capacity) is tracked separately from intervention pay (for
completed work) -- so compensation never depends on whether the eventual
determination says `Impaired` or `Active`.

```
Incident → Primary assigned → SLA at risk → Relief / overflow → Determination → RIFT state transition
```

The first deterministic planner for this exists at
[`off-chain/src/attester-availability.ts`](off-chain/src/attester-availability.ts),
covered by 8 unit tests (capacity, relief escalation, SLA boundaries,
duplicate incidents, integer-cent payments). It is the deterministic foundation
for a future operated availability service; the implementation boundary and
next production steps are indexed in [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md).

## What this entry demonstrates

- **Shown:** an operation accepted while the asset is `ACTIVE` is rejected
  once it is `IMPAIRED`, and the only road to `IMPAIRED` goes through quorum
  confirmation plus an elapsed challenge window. Covered by on-chain unit
  tests and by an end-to-end test against a local devnet.
- A separate [escrow validator](spec/credit-gate.md) releases a deposit to its
  beneficiary using the state NFT as a reference input, while leaving that
  reference available to other consumers.
- **Quorum capability:** the contract supports M-of-N signers; the web demo
  provides the accessible single-wallet path, while multi-party authorization
  is covered in the validator tests.
- **Scope and transparency:** the complete limitation register is in
  [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md), with the normative record in
  [`spec/rift.md`](spec/rift.md#8-known-limitations-and-open-findings).

## Tests and verification

Current local verification:

| Check | Result |
|---|---:|
| Aiken on-chain checks | 31/31 passed |
| Offline off-chain tests | 13/13 passed |
| Yaci devnet integration | 1 lifecycle test available; not run here because `yaci-devkit` is not installed |
| Frontend production build | Passed |

The 13 off-chain tests include five contract tests and eight deterministic
attester-availability tests. The Yaci integration test is reported separately
and is not counted as passed in this environment. Run the full lifecycle with:

```bash
CARDANO_INIT_REQUIRE_DEVNET=1 just test-integration
```

**Tests prove the code does what it claims. They don't find what it
doesn't claim to guard against.** Before this submission, RIFT went through
two internal red-team rounds looking specifically for that gap -- 13
findings total (`F1`-`F6`, `R2-1`-`R2-7`), tracked to a current disposition
in [`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md) and
[`spec/rift.md` §8](spec/rift.md#8-known-limitations-and-open-findings),
not quietly dropped once found:

- **Two findings were fixed with a regression test red before the patch
  and green after**, not just asserted fixed: `R2-1` (a continuation could
  drain lovelace while keeping the state NFT) and `R2-3` (an empty evidence
  hash could reach confirmation).
- **`F3` -- no independent challenger** (the same quorum that confirms a
  claim could also reverse it) was flagged citing a real precedent, the
  March 2025 UMA/Polymarket $7M mis-resolution, and is now resolved: see
  [`spec/rift.md` §8, F3](spec/rift.md#8-known-limitations-and-open-findings).
- **What's still open is published, not hidden:** `F4`-`F6` and four `R2-*`
  items remain open with their exact scope stated in `spec/rift.md` §8 --
  an open finding documented honestly is worth more than an unverified
  claim of "fully secure."

## Getting started

Prerequisites: [Node.js](https://nodejs.org) 20+, [`just`](https://github.com/casey/just#installation),
and [Aiken](https://aiken-lang.org/installation-instructions) v1.1.24 (only
needed to rebuild the on-chain component -- the compiled blueprint is
already committed, see the shortcut below).

```bash
git clone https://github.com/annatchijova/rift.git
cd rift
just build              # compile the contract and the TypeScript
just test               # all tests; the devnet end-to-end run needs yaci-devkit
just frontend           # web demo against preprod with a Lace wallet
```

**Just want to run the frontend, no Aiken installed?** The compiled
blueprint (`blueprint/plutus.json`) is already committed, so you can skip
the on-chain build entirely:

```bash
npm install --prefix off-chain && npm run build --prefix off-chain
npm install --prefix frontend && npm run dev --prefix frontend
```

Then open the URL Vite prints (typically `http://localhost:5173`), or use
the hosted copy linked below -- either way you'll need your own preprod
provider key and a Lace wallet to drive the demo (see below); the static
"Live on preprod" section on the landing page needs neither.

## Try it

`just frontend` opens the landing page; click through to **Product demo**
(`/app.html`) to drive the state machine, or **Verifier** (`/verify.html`)
to read chain state directly. Both ask for a preprod provider key in the
page — a bare Blockfrost project id, or a full Demeter Blockfrost-port URL
(create one at
[console.demeter.run](https://console.demeter.run), network preprod, since
Blockfrost stopped accepting new accounts and closes its preprod API on
2026-12-30). No key is ever hardcoded or stored in the repo.

The frontend ships [`frontend/.env.example`](frontend/.env.example) as an
optional template. Copy it to the gitignored `frontend/.env.local` and set
`VITE_BLOCKFROST_PROJECT_ID` if you want the page to pre-fill the provider
field; the page also accepts the key interactively.

Lace's own confirmation popup sometimes opens in a separate Chrome window
instead of a floating popup over the page -- if it seems to vanish after
clicking an action button, check for another browser window before retrying.
Submitting several transactions back to back can also surface a
`CannotCreateEvaluationContext: Unknown transaction input` error if Lace's
own UTxO cache has not yet caught up with the previous transaction; waiting a
few seconds (or opening the Lace extension once to force a refresh) and
retrying resolves it. See `spec/rift.md` §8 for the write-up.

**Hosted:** [rift-beta-lac.vercel.app](https://rift-beta-lac.vercel.app)
runs the same site built from this repo, with the landing page, the
product demo and the independent verifier.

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
- [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md): the visible register of
  technical, commercial and legal limitations, with links to the normative
  evidence.
- [Market research](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf):
  every hypothesis in the business model checked against a sourced, dated
  figure -- market size, direct competition, legal weight of the `IMPAIRED`
  state, quorum-collusion precedent. Some hypotheses needed correcting
  (the oft-cited US$4T tokenization figure is mostly debt, not on-chain real
  estate), and the corrections are in the business model, not hidden.
- [`docs/TECHNICAL.md`](docs/TECHNICAL.md): architecture, contract design,
  transaction flow, tests, configuration.
- [`docs/TECHNICAL.es.md`](docs/TECHNICAL.es.md): the same technical overview
  in Spanish.
- [`docs/FAQ_ADVERSARIALES.md`](docs/FAQ_ADVERSARIALES.md) and
  [`docs/FAQ_ADVERSARIALES_ES.md`](docs/FAQ_ADVERSARIALES_ES.md): 64
  adversarial judge questions and evidence-bounded answers, in English and
  Spanish. Same content as the [FAQ page](https://rift-beta-lac.vercel.app/faq.html)
  and its [Spanish counterpart](https://rift-beta-lac.vercel.app/es/faq.html),
  generated from one source so the four cannot drift. The hosted site serves
  the Markdown too, at
  [`/docs/faq.en.md`](https://rift-beta-lac.vercel.app/docs/faq.en.md) and
  [`/docs/faq.es.md`](https://rift-beta-lac.vercel.app/docs/faq.es.md), so the
  answers stay readable (and feedable to a model) without the site.
- [`spec/rift.md`](spec/rift.md): the formal specification: actors, datum,
  redeemers, invariants, limitations.
- [`docs/TOOLS.md`](docs/TOOLS.md): what AI tooling may and may never do in
  RIFT.
- [`docs/JUDGE.md`](docs/JUDGE.md): one page, five judging criteria, three
  concrete linked proofs each -- the fastest way to check a claim.

## Deployment (preprod)

Two live instances. Full transaction history, the real-world-UTxO
cross-checks and the honest write-up of what went wrong along the way are in
[`spec/rift.md` §8.3-8.5](spec/rift.md#8-known-limitations-and-open-findings).
The normalized evidence index is in the
[deployment manifest](docs/DEPLOYMENT_MANIFEST.md).

**`RIFT-HOUSE-001`** (1-hour challenge window) — reached `UnderReview`
(confirmed) and is left there; see §8.5 for why finishing it needs the
pre-F2-fix validator build:

- Script address: `addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr`
- Policy ID: `68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff6`
- Register: [`1ec4c07b…`](https://preprod.cardanoscan.io/transaction/1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e) · Financial op (accepted): [`f493ee2d…`](https://preprod.cardanoscan.io/transaction/f493ee2d961c99ec35d8b207fb0071a1be6f96f591e8bfd01d0e7f9c40008fb9) · Propose: [`d0cfaa14…`](https://preprod.cardanoscan.io/transaction/d0cfaa142d71264b0920918196fbae6291d8c890e46d97eb0738d71f14803546) · Confirm: [`21a053cc…`](https://preprod.cardanoscan.io/transaction/21a053cc2815f3581ca3ef2d6855d250bbaa96ed1b21e88aef30b22d85173bba)

**`RIFT-HOUSE-DEMO`** (90s challenge window) — completed the **full**
lifecycle including the credit gate, on both sides of `Active`:

- Script address: `addr_test1wzzu0kv332axw9ascw2duta9yc5w5pnzacfnvq8gkeryr5gy27veu`
- Policy ID: `85c7d9918aba6717b0c394de2fa52628ea0662ee133600e8b64641d1`
- Register: [`98345f27…`](https://preprod.cardanoscan.io/transaction/98345f2717658fcf835433efe681d131941c40d410c07856becb5f1b54c41b02) · Propose: [`ff4c93c5…`](https://preprod.cardanoscan.io/transaction/ff4c93c5bf0eb98727cf3ad006d3f2dd48837e4f5a88e2a0fd8b5f59be3d75df) · Confirm: [`aaa05187…`](https://preprod.cardanoscan.io/transaction/aaa0518782c60b9cb3cee46106131f5b17529ce07463efe6b5ad211dee3568c7) · **Finalize (`Impaired`): [`8ac62c30…`](https://preprod.cardanoscan.io/transaction/8ac62c3048efcdd055512c37bc9af42efc8a37e01136535a483a7d9c4d0e4b23)**
- Credit gate script address: `addr_test1wqxtmqermhmwev7jpl8ftd4l5nnxk7s4wnwfry8mz2294ms09uqlp`
- Credit gate: deposit [`aa62ec16…`](https://preprod.cardanoscan.io/transaction/aa62ec160401fa6dbb859feb1a70785dfdb2cee825905d93f914e1799a467f90), release while `Active` (accepted) [`1d424e9b…`](https://preprod.cardanoscan.io/transaction/1d424e9be36cf51d8a68c8653b4515bec747f5e19ababdcecd350503d93bcd5b), release while `Impaired` (rejected by the validator, no tx hash — see §8.4). A second deposit ([`85bbf685…`](https://preprod.cardanoscan.io/transaction/85bbf6858a4811ae1ac4205e8db5419c2f288e624e9df3e515820a6f5ab5e235)) is still locked at this address — a live illustration of the documented limitation that a deposit stays locked indefinitely once its referenced asset turns terminal.

## Old frontend (historical)

The hosted site above is the current frontend. These eleven screenshots are
from the earlier, unstyled form-based UI used for the first preprod runs on
2026-12-11 -- kept here for before/after context. Blockfrost/Demeter
project tokens are redacted; everything else (addresses, tx hashes, Lace
confirmations) is real preprod data, already public on-chain.

<table>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/01-rift-register-redacted.png" alt="Old frontend: register form"><p align="center">Register</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/02-rift-connected-redacted.png" alt="Old frontend: wallet connected"><p align="center">Connected</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/03-rift-lace-overview-redacted.png" alt="Old frontend with Lace panel open"><p align="center">Lace overview</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/04-rift-lace-connected-redacted.png" alt="Old frontend: Lace connected, tADA balance"><p align="center">Lace connected</p></td>
</tr>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/05-rift-lace-register-redacted.png" alt="Old frontend: register building"><p align="center">Register (building)</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/06-rift-lace-confirm-redacted.png" alt="Lace transaction confirmation popup"><p align="center">Lace confirm</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/07-rift-lace-cbor-redacted.png" alt="Lace showing raw unsigned transaction CBOR"><p align="center">Lace CBOR</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/08-rift-lace-signed-redacted.png" alt="Lace: transaction signed successfully"><p align="center">Lace signed</p></td>
</tr>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/09-rift-financial-operation-redacted.png" alt="Old frontend: financial operation submitted"><p align="center">Financial operation</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/10-rift-credit-gate-redacted.png" alt="Old frontend: credit gate deposit escrow submitted"><p align="center">Credit gate deposit</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/11-rift-status-countdown-redacted.png" alt="Old frontend: UnderReview state with challenge-window countdown"><p align="center">Challenge countdown</p></td>
<td width="25%"></td>
</tr>
</table>

## Team and credits

Anna Tchijova (solo entry), with assistance from LLMs (Claude, Codex, Junie,
ChatGPT, Gemini, and Kimi) — see [`docs/AI_ASSISTANCE.md`](docs/AI_ASSISTANCE.md)
for which did what. See also [`AUTHORS.md`](AUTHORS.md) for authorship,
AI-assistance transparency and the development methodology, or
[`AUTHORS.es.md`](AUTHORS.es.md) for the Spanish version. The separately
attributed [Codex red-team contribution](docs/RED_TEAM_CODEX.md) and
[Claude Code red-team contribution](docs/RED_TEAM_CLAUDE_CODE.md) are also
available, as are the [Junie contribution](docs/RED_TEAM_JUNIE.md) and the
[final adversarial review by Kimi](docs/RED_TEAM_KIMI.md), which reopened
finding F3.

Built with [cardano-init](https://github.com/input-output-hk/cardano-init)
(Apache-2.0) and the Smart Wallet/Multisig signature check from
[ContractsLibrary](https://github.com/input-output-hk/contracts-library)
(Apache-2.0, Copyright Input Output (Hong Kong) Ltd.), used only for the
attester quorum. Everything else under `on-chain/validators/` and
`off-chain/src/` is new work for this hackathon.

Transactions are built with [MeshJS](https://meshjs.dev) and signed by a
[Lace](https://www.lace.io) wallet over CIP-30 -- every real transaction
referenced in this README was signed from Lace on preprod, not simulated.
