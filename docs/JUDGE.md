# RIFT -- for the judges

One page, five criteria, concrete links. No sales prose -- if a claim is
not backed by a link below, do not trust it until you have checked
[`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)
or the open issues yourself.

**Fastest path to verify anything on this page without installing
anything:** the [hosted site](https://rift-beta-lac.vercel.app)'s
["Execution evidence"](https://rift-beta-lac.vercel.app/#execution-evidence)
section links every transaction below directly to Cardanoscan, and its
[independent verifier](https://rift-beta-lac.vercel.app/verify.html) reads
the live ledger state in your browser -- no RIFT code trusted, just a
provider key.

## Technical execution

- The [CI workflow](../.github/workflows/ci.yml) runs the Aiken and offline TypeScript tests and builds the frontend. The current local verification, run 2026-12-13, reports 31/31 Aiken checks, 13/13 offline off-chain tests (including eight availability-planner tests), and a separate Yaci lifecycle test that requires `yaci-devkit`. Counts in this repository grow with the suite -- 16 checks at `0ab88e5`, 28 at the round-2 review, 31 now -- so each one is quoted with the revision or date it was taken at rather than as a standing figure. The [dated Yaci run](../spec/rift.md#82-follow-up-verification-on-2026-12-11) records the tool versions and local result. To require a devnet, run `CARDANO_INIT_REQUIRE_DEVNET=1 just test-integration` and inspect the integration test result.
- Two independent asset instances deployed and driven on **real preprod**,
  not a mock: [`README.md` § Deployment
  (preprod)](../README.md#deployment-preprod) lists every transaction with
  Cardanoscan links, including the full `Active → UnderReview → Impaired`
  cycle and the credit-gate escrow accepting a release while `Active` and
  rejecting one while `Impaired`.
- The [deployment evidence manifest](DEPLOYMENT_MANIFEST.md) identifies the
  recommended demo instance, its policy and script identifiers, confirmed
  transaction history and the historical build-drift boundary.
- A second, independent implementation of state verification
  ([`scripts/verify-preprod.mjs`](../scripts/verify-preprod.mjs), also
  live in the browser at `/verify.html`) decodes the on-chain CBOR by
  hand, with zero imports from the project's own off-chain library --
  built specifically so a reviewer does not have to trust this codebase's
  own reporting of its state.

## Innovation

- RIFT is a **state layer**, not an oracle and not a marketplace: it never
  decides what happened to a real-world asset, only what a confirmed,
  time-bounded, quorum-authorized determination unlocks or blocks for
  other contracts. See [`docs/BUSINESS_MODEL.md` §1-2](BUSINESS_MODEL.md).
- Grounded in a real precedent, not a hypothetical: RealT (Ethereum/Gnosis)
  paid dividends on ~400 Detroit properties the city sued over as
  uninhabitable, ending in voluntary liquidation in July 2026 -- exactly
  the gap a verifiable on-chain state would have surfaced early. Sourced
  research, not a RIFT-invented number, in
  [`docs/BUSINESS_MODEL.md`](BUSINESS_MODEL.md).
- A concrete, realistic first integration candidate was identified, not
  just asserted: **FluidTokens** (Cardano P2P lending already accepting
  NFTs as collateral) -- see [`docs/BUSINESS_MODEL.md`
  §8](BUSINESS_MODEL.md#8-risks).

## Completion

- The short-window instance completed the escrow lifecycle on preprod (see
  Technical execution above). `Completion` here is a transaction history
  you can click through, not a diagram.
- What is deliberately **not** built is stated, not hidden: single-asset
  deployments, single-signer demo quorum, no real lending contract behind
  the financial-operation gate -- [`README.md` § What this entry
  shows](../README.md#what-this-entry-shows-and-what-it-doesnt).
- The one instance that could *not* be driven to completion
  (`RIFT-HOUSE-001`, stuck at `UnderReview` after a dev-server build-drift
  bug) is documented with its root cause, not quietly abandoned --
  [`spec/rift.md` §8.5](../spec/rift.md#8-known-limitations-and-open-findings).

## Security

- Two internal red-team rounds, with findings, dispositions and current
  status tracked in one place:
  [`docs/RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md).
- Two regressions were red before the fix and green after, not just
  asserted fixed: `R2-1` (a continuation could drain lovelace while
  keeping the state NFT) and `R2-3` (an empty evidence hash could reach
  confirmation) -- see the tests named in [`spec/rift.md`
  §8](../spec/rift.md#8-known-limitations-and-open-findings).
- `F3` (no independent challenger -- the same quorum confirmed and
  disputed) was flagged as the one to close first, with a concrete
  precedent (the March 2025 UMA/Polymarket $7M mis-resolution) cited as
  the reason. It is **partially** addressed, and the gap is published
  rather than papered over: `rift_asset` takes a separate
  `challengers`/`challenge_threshold` pair and `Dispute` requires it to
  reverse a confirmed claim, but the validator never checks that the two
  key lists are disjoint, so independence is configured and not enforced.
  An external adversarial review caught the documentation claiming
  otherwise; the test
  `dispute_confirmed_succeeds_when_challengers_overlap_members`
  demonstrates the overlapping case -- [`spec/rift.md`
  §8](../spec/rift.md#8-known-limitations-and-open-findings),
  [`docs/RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md).
- A real bug found *while building*, not injected for the hackathon: a
  frontend "submitted" transaction that never actually confirmed on-chain
  (dropped from mempool), caught by re-polling the ledger instead of
  trusting the app's own report -- [`spec/rift.md`
  §8.4](../spec/rift.md#8-known-limitations-and-open-findings).

## Tools

- First commit generated by `cardano-init`; the project keeps its
  interface contract (components meet only through
  `blueprint/plutus.json` and `.env`) --
  [`docs/TECHNICAL.md` §2](TECHNICAL.md#2-repository-architecture).
- ContractsLibrary is used for exactly one thing: `members_signed` from
  Smart Wallet/Multisig, for the attester quorum. Why **not** Event-
  Triggered Assets (CIP-113's closest-sounding primitive): it is a
  *time*-triggered schedule primitive (e.g. bond coupons), not an
  *externally-determined* one -- it does not solve RIFT's actual
  determination problem, and using it anyway would have been decorative.
  Full reasoning in [`docs/TOOLS.md`](TOOLS.md) and
  [`docs/TECHNICAL.md` §4.4](TECHNICAL.md#44-quorum-check-reused-from-contractslibrary).
- Required commands all run and are documented end to end, including a
  path that needs no Aiken install at all (the compiled blueprint is
  already committed) -- [`README.md` § Getting
  started](../README.md#getting-started).

---

*Everything above is dated 2026-12-11/12. If you find a claim here that
the linked evidence does not actually support, that is a bug in this
document -- please say so.*
