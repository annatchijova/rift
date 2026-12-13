# RIFT: technical overview

[English README](../README.md) | [README en español](../README.es.md) | **Technical**

This document is for reviewers who want to know how RIFT is built and what
evidence backs each claim. The short version is in the [README](../README.md);
the normative specification is [`spec/rift.md`](../spec/rift.md). Where this
document and the validator disagree, the validator
(`on-chain/validators/rift.ak`) is what runs, and the disagreement is a bug.

For a concise, navigable register of the remaining technical, commercial and
legal scope, see [`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md). The full
normative findings and evidence remain in [`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings).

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
| `frontend/` | Vite, vanilla TS, CIP-30 | Bilingual static site: landing, product demo, independent verifier and FAQ, in English at the root and in Spanish under `es/`; `questions.html` is kept as a redirect to the FAQ |
| `devnet/` | Yaci DevKit | Throwaway local chain for integration tests |
| `spec/` | Markdown | Specification the code is reviewed against |
| `docs/` | Markdown | This document; AI authority matrix (`TOOLS.md`) |

`rift_asset` is one multivalidator: `mint` and `spend` compile to the same
script, so its policy ID and its script address share one hash
(`off-chain/src/contract.ts`, comment at `getRiftValidators`).

### 2.1 Repository tree

Everything actually tracked by git (`git ls-tree -r HEAD`), no
`node_modules`, no build output:

```
.
├── .github
│   └── workflows
│       └── ci.yml
├── blueprint
│   ├── .gitkeep
│   └── plutus.json
├── devnet
│   ├── scripts
│   │   ├── devnet-test.sh
│   │   └── set-env.mjs
│   ├── Justfile
│   ├── README.md
│   └── integration.test.mjs
├── docs
│   ├── AI_ASSISTANCE.es.md
│   ├── AI_ASSISTANCE.md
│   ├── BUSINESS_MODEL.md
│   ├── JUDGE.md
│   ├── MODELO_DE_NEGOCIO.md
│   ├── RED_TEAM_ROUNDS.md
│   ├── TECHNICAL.md
│   ├── TECHNICAL.es.md
│   └── TOOLS.md
├── frontend
│   ├── public
│   │   ├── docs
│   │   │   └── rift-business-model-research.pdf
│   │   ├── fonts
│   │   │   ├── OFL-IBMPlexMono.txt
│   │   │   ├── OFL-Inter.txt
│   │   │   ├── OFL-SourceSerif4.txt
│   │   │   ├── README.md
│   │   │   ├── ibm-plex-mono-400.woff2
│   │   │   ├── ibm-plex-mono-500.woff2
│   │   │   ├── inter.woff2
│   │   │   └── source-serif-4.woff2
│   │   ├── favicon.svg
│   │   └── logo-on-navy.png
│   ├── src
│   │   ├── verify
│   │   │   ├── cbor.ts
│   │   │   ├── ledger.ts
│   │   │   ├── main.ts
│   │   │   ├── page.ts
│   │   │   ├── rift-datum.ts
│   │   │   └── strings.ts
│   │   ├── faq.ts
│   │   ├── fonts.css
│   │   ├── main.ts
│   │   ├── strings.ts
│   │   ├── styles.css
│   │   └── vite-env.d.ts
│   ├── es
│   │   ├── app.html
│   │   ├── faq.html
│   │   ├── index.html
│   │   └── verify.html
│   ├── .env.example
│   ├── Justfile
│   ├── app.html
│   ├── faq.html
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── questions.html
│   ├── tsconfig.json
│   ├── verify.html
│   └── vite.config.ts
├── off-chain
│   ├── scripts
│   │   └── bundle-blueprint.mjs
│   ├── src
│   │   ├── cli.ts
│   │   ├── contract.integration.test.ts
│   │   ├── contract.test.ts
│   │   ├── contract.ts
│   │   ├── attester-availability.ts
│   │   ├── attester-availability.test.ts
│   │   ├── credit-gate.ts
│   │   ├── index.ts
│   │   └── node.ts
│   ├── .env.example
│   ├── Justfile
│   ├── package-lock.json
│   ├── package.json
│   └── tsconfig.json
├── on-chain
│   ├── lib
│   │   └── helpers.ak
│   ├── validators
│   │   ├── rift.ak
│   │   └── rift_credit_gate.ak
│   ├── Justfile
│   ├── aiken.lock
│   ├── aiken.toml
│   └── plutus.json
├── scripts
│   └── verify-preprod.mjs
├── spec
│   ├── README.md
│   ├── credit-gate.md
│   └── rift.md
├── .env
├── .gitignore
├── AGENTS.md
├── CLAUDE.md
├── Justfile
├── LICENSE
├── README.es.md
├── README.md
└── vercel.json
```

### 2.3 The hosted site

Four content pages in two languages plus one redirect, one Vite multi-entry build
(`frontend/vite.config.ts`), deployed to
[rift-beta-lac.vercel.app](https://rift-beta-lac.vercel.app) via
`vercel.json` at the repo root:

- **`index.html`** -- landing page. Static only, no script tag: the
  "Execution evidence" walkthrough links every real transaction directly to
  Cardanoscan and is built from `<details>` elements, so it needs no wallet,
  no provider key and no JavaScript to prove anything.
- **`app.html`** -- the product demo (originally the project's only page;
  moved here when the landing page was added). Needs a Lace wallet and a
  provider key, same as before.
- **`faq.html`** -- 64 adversarial judge questions answered from this
  repository's own documents, with local search, per-question deep links and
  an expand-all control (`frontend/src/faq.ts`, ~1.6 KB). The questions and
  answers are plain markup; the script is progressive enhancement only. Opens
  without credentials.

  The page is **generated, not hand-written**: `frontend/scripts/build-faq.mjs`
  renders four outputs from `frontend/content/faq.{en,es}.json` -- this page,
  its Spanish counterpart, and the two Markdown exports
  [`docs/FAQ_ADVERSARIALES.md`](FAQ_ADVERSARIALES.md) and
  [`docs/FAQ_ADVERSARIALES_ES.md`](FAQ_ADVERSARIALES_ES.md), which are also
  copied into `public/docs/` so the site serves them at `/docs/faq.en.md` and
  `/docs/faq.es.md`. Edit the JSON, then `just -f frontend/Justfile faq`; the
  npm `build` script runs the generator first, so a deploy cannot ship an
  output that disagrees with the content. `npm run faq:check` fails if the
  committed outputs are stale.
- **`questions.html`** -- the previous Q&A page, kept as a redirect to
  `faq.html` because `README.md` and earlier submissions link to that route.
- **`es/index.html`, `es/app.html`, `es/verify.html`, `es/faq.html`** -- the
  Spanish mirror. Separate static pages rather than a runtime language
  switch, for one reason: `index.html` carries no script tag, and the
  evidence it presents has to stand without one. Each page declares its own
  `lang`, links its counterpart with `hreflang`, and offers it in the nav.
  The text the scripts generate at runtime follows the page's `lang` through
  two small locale tables -- `src/strings.ts` for the demo and
  `src/verify/strings.ts` for the verifier, deliberately separate so the
  verifier keeps importing nothing the application also imports. State
  names, redeemer names, datum field names and every identifier stay in
  English in both languages: they are literal on-chain values, and
  translating them would break a reader checking them against an explorer.
- **`verify.html`** -- the independent verifier, also runnable from the
  terminal as `scripts/verify-preprod.mjs`. Its logic
  (`frontend/src/verify/{cbor,ledger,rift-datum,page,main}.ts`) imports
  nothing from `rift-off-chain` or Mesh -- own hand-rolled CBOR reader,
  own fetch calls to a Blockfrost-compatible endpoint. It compiles to its
  own ~15 KB JS chunk, entirely separate from `app.html`'s Mesh-heavy
  bundle, so visiting the verifier never downloads the wallet/transaction-
  building code at all.

No preprod provider key is baked into the hosted build or into
`vercel.json`: both `app.html` and `verify.html` ask for one in the page.
Baking a real key into a public production bundle would expose it (and
whatever it's rate-limited or billed against) to anyone who opens the
site. Note the one way a key *can* reach a bundle: `VITE_BLOCKFROST_PROJECT_ID`
in a local `frontend/.env.local` is inlined by Vite at build time, in
production builds as well as `dev`. That file is gitignored and never
reaches Vercel, so the hosted build is unaffected -- but a `dist/` built
locally with it set does contain the key, and must not be deployed or
published.

Typography and the wordmark are served from this origin as well: the three
font families live in `frontend/public/fonts/` with their SIL Open Font
License texts beside them (see that directory's `README.md`), and the navy
header uses a recoloured copy of the wordmark, `logo-on-navy.png`, rather
than an SVG filter applied to the light-background one. No page makes a
third-party request of any kind.

### 2.2 Security review

RIFT went through two internal red-team rounds before this submission, not
just the usual "write some tests and ship." The findings (what was looked
for, what was found, what got fixed, what is still open) are in
[`docs/RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md), cross-referenced with the
same findings' current disposition in
[`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings).
Two of those findings (R2-1, a value-drain bug; R2-3, an empty-evidence gap)
had regression tests written *before* the fix, confirmed red, then confirmed
green after -- not just asserted fixed.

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
    CONFIRMED --> ACTIVE: Dispute<br/>challenge_threshold challengers sign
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
| `threshold` | `Int` | Distinct member signatures to confirm, or to withdraw an unconfirmed proposal |
| `challengers` | `List<VerificationKeyHash>` | Challengers, intended to be disjoint from `members`; the validator does not check it (spec/rift.md, F3) |
| `challenge_threshold` | `Int` | Distinct challenger signatures to dispute a *confirmed* claim |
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
| `ProposeAttestation{h, s}` | `Active`, `s = Impaired`, `h ≠ ""` | ≥ 1 member | — | `UnderReview`, stores `h` and `s` |
| `QuorumConfirm` | `UnderReview`, not confirmed, `h ≠ ""` | ≥ `threshold` members | finite upper bound `t` | `confirmed`, `deadline = t + window` |
| `Dispute` | `UnderReview`, unconfirmed | ≥ `threshold` members | — | back to resting `Active` |
| `Dispute` | `UnderReview`, confirmed | ≥ `challenge_threshold` challengers | strictly before deadline | back to resting `Active` |
| `FinalizeTransition` | `UnderReview`, confirmed | none | lower bound ≥ `deadline` | `state = requested_state`, fields reset |
| `RequestFinancialOperation` | `Active` | none | — | datum unchanged |

Every spend branch requires the asset NFT to be re-output to the same address
with the same full `Value` (including lovelace), no reference script, and
exactly the expected datum (`continuation_matches`). The NFT therefore never
leaves the script, and the UTxO's value cannot be drained.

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

`Dispute` calls `members_signed` with two different quorums depending on
`old_datum.confirmed`: `(members, threshold, ...)` to withdraw an
unconfirmed proposal, or `(challengers, challenge_threshold, ...)` to
reverse a confirmed claim. Confirming and disputing a confirmed claim are
therefore governed by two different *parameters*.

They are not disjoint *by construction*, and an earlier version of this
paragraph said they were. The validator never compares the two lists, and
both are chosen by whoever compiles the script: deploy an instance whose
`challengers` repeats the keys in `members`, and the quorum that confirmed a
claim satisfies the confirmed branch of `Dispute` as well.
`dispute_confirmed_succeeds_when_challengers_overlap_members` in `rift.ak`
demonstrates it. Independence is a property of a deployment's configuration,
not of the protocol -- see [`spec/rift.md` §8, F3](../spec/rift.md#8-known-limitations-and-open-findings)
for the disposition and [`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md) for how
the claim was caught.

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
| 3 | NFT stays at the script; full `Value`, including lovelace, is unchanged | `continuation_matches` | every spend test; `request_financial_operation_rejects_lovelace_drain`, `finalize_transition_rejects_lovelace_drain` |
| 4 | `Impaired` only via quorum confirmation | `FinalizeTransition` requires `confirmed`; only `QuorumConfirm` sets it | `quorum_confirm_fails_below_threshold` |
| 5 | No finalization before the deadline | lower-bound check | `finalize_transition_fails_before_deadline`, `..._succeeds_after_deadline` |
| 6 | Evidence committed before confirmation | proposal and `QuorumConfirm` reject empty hash | `propose_attestation_rejects_empty_evidence`, `quorum_confirm_success` |
| 7 | Only `Active → Impaired` can be requested | `ProposeAttestation` checks | `propose_attestation_fails_when_not_active` |
| 8 | Quorum can withdraw one unconfirmed claim; it cannot prevent immediate re-proposals by one member (R2-2) | `Dispute` needs `threshold` signatures; `ProposeAttestation` needs one | withdrawal tests; repeat-proposal evaluator PoC (not committed) |

## 7. Testing

| Suite | Where | What it covers | Command |
|---|---|---|---|
| On-chain unit tests | `on-chain/validators/rift.ak` | Asset-state tests cover the dispute deadline, redeemer success and failure paths, withdrawal of an unconfirmed proposal, two full-value/lovelace drain rejections, and empty-evidence rejection | `just test-on-chain` |
| Escrow unit tests | `on-chain/validators/rift_credit_gate.ak` | Release with an authenticated Active reference, review and impairment states, NFT identity, missing reference, wrong address, beneficiary signature and multiple script inputs | `just test-on-chain` |
| Off-chain unit tests | `off-chain/src/contract.test.ts` | Datum encoding: field order, constructor tags, sentinels | `just test-off-chain` |
| Attester availability unit tests | `off-chain/src/attester-availability.test.ts` | Deterministic regional capacity, relief assignment, duplicate incident handling, SLA boundaries, service credits and finding-independent pay | `just test-off-chain` |
| Attester availability replay | `off-chain/src/attester-availability-demo.ts` | Deterministic JSON fixture showing primary assignment, relief reassignment, overflow and finding-independent completion pay | `npm run demo:availability --prefix off-chain` |
| End-to-end | `off-chain/src/contract.integration.test.ts` | Register, release a funded escrow while Active, reject release under review, confirm, wait, finalize, and reject release while Impaired on a Yaci devnet | `just test-integration` |

Caveats on the evidence:

- **The end-to-end test needs `yaci-devkit`** (`npm install -g
  @bloxbean/yaci-devkit`). Without it, `just test-integration` runs a smoke
  check only and passes, so a green `just test` on a machine without
  `yaci-devkit` does **not** mean the end-to-end flow ran.
- **The end-to-end test uses one wallet** as funder, attester and sole quorum
  member (threshold 1): a single mnemonic signs as a single key. Multi-signer
  thresholds are covered only by the on-chain unit tests, with fabricated
  signatories.
- The devnet test builds a timely dispute with the quorum as required signer for script
  evaluation, then submits finalization after expiry. A dispute confirmed in
  a block is outside this integration test.
- **CI** ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) builds
  and tests both contract components and builds the frontend on pushes to master, so a reviewer
  does not have to take the README's "it builds" on faith. It does **not**
  run the devnet end-to-end test (standing up Yaci DevKit in a hosted runner
  was out of scope for the time available); that test still requires
  `yaci-devkit` locally, exactly as stated above.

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

**Hosting:** `vercel.json` at the repo root builds `off-chain` then
`frontend` in that order (Vercel's default single-directory build is not
enough, since `frontend` depends on `rift-off-chain` as a local `file:`
package that must already be built) and deploys `frontend/dist` as a
multi-page static site -- see §2.3.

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

Findings from reading the validator (full scope and evidence in
[`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)):

- **R2-1 (fixed).** Continuations now preserve the complete `Value`, including
  lovelace; both drain regressions were red before the change and pass now.
- **R2-3 (fixed).** Empty evidence is rejected when proposing; its regression
  test was red before the guard and passes now.
- **F1 (partially addressed; R2-2 remains open).** The quorum can withdraw an
  individual unconfirmed proposal, but one member can immediately propose
  again. The quorum must act on every repeat; there is no cooldown or penalty.

F2 is resolved for new policies. Confirmed disputes expire at the challenge deadline.
F3 is **partially** addressed: `Dispute` requires a separate
`challengers`/`challenge_threshold` quorum to reverse a confirmed claim, but the
validator does not check that the two key lists are disjoint, so independence is
configured rather than enforced (§4.4 above; `spec/rift.md` §8, F3).

Open: **F4** (non-empty evidence is
  not format/content-validated), **F5** (`IMPAIRED` is terminal), **R2-2**
  (repeat proposals), **R2-5** (no maximum challenge-deadline horizon), **R2-6**
  (older deployed policies are not retired by a script update), and **R2-7**
  (unconstrained registration stake credential and an unverified competing-
  spend race). See the spec for evidence limits and revisit conditions.
