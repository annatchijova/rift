# RIFT deployment evidence manifest

**Purpose:** provide one index for the preprod instances used by the demo and
make the reproducibility boundary explicit. This document records observed
chain evidence; it does not claim that either historical instance was deployed
from the current `HEAD`. Use the [preprod demo evidence
runbook](DEMO_EVIDENCE_RUNBOOK.md) when producing a fresh instance.

## Environment

| Field | Value |
|---|---|
| Network | Cardano preprod |
| On-chain language | Aiken v1.1.24, Plutus V3 |
| Current repository reference | `master` at the time this file was written |
| Current verification | 31/31 Aiken checks; 13/13 offline off-chain tests, run 2026-12-13 |
| Independent verifier | [`scripts/verify-preprod.mjs`](../scripts/verify-preprod.mjs) |

## Recommended demo instance

Use `RIFT-HOUSE-DEMO` for the presentation. It completed the short-window
lifecycle and has the clearest evidence of the financial consequence:

| Field | Value |
|---|---|
| Logical asset | `RIFT-HOUSE-DEMO` |
| Challenge window | 90 seconds |
| Script address | `addr_test1wzzu0kv332axw9ascw2duta9yc5w5pnzacfnvq8gkeryr5gy27veu` |
| Policy ID | `85c7d9918aba6717b0c394de2fa52628ea0662ee133600e8b64641d1` |
| Final observed state | `IMPAIRED` |
| Credit-gate address | `addr_test1wqxtmqermhmwev7jpl8ftd4l5nnxk7s4wnwfry8mz2294ms09uqlp` |

### Confirmed transaction history

| Step | Transaction |
|---|---|
| Register | [`98345f27…`](https://preprod.cardanoscan.io/transaction/98345f2717658fcf835433efe681d131941c40d410c07856becb5f1b54c41b02) |
| Deposit escrow | [`aa62ec16…`](https://preprod.cardanoscan.io/transaction/aa62ec160401fa6dbb859feb1a70785dfdb2cee825905d93f914e1799a467f90) |
| Release while `Active` | [`1d424e9b…`](https://preprod.cardanoscan.io/transaction/1d424e9be36cf51d8a68c8653b4515bec747f5e19ababdcecd350503d93bcd5b) |
| Propose attestation | [`ff4c93c5…`](https://preprod.cardanoscan.io/transaction/ff4c93c5bf0eb98727cf3ad006d3f2dd48837e4f5a88e2a0fd8b5f59be3d75df) |
| Quorum confirm | [`aaa05187…`](https://preprod.cardanoscan.io/transaction/aaa0518782c60b9cb3cee46106131f5b17529ce07463efe6b5ad211dee3568c7) |
| Finalize to `Impaired` | [`8ac62c30…`](https://preprod.cardanoscan.io/transaction/8ac62c3048efcdd055512c37bc9af42efc8a37e01136535a483a7d9c4d0e4b23) |
| Second escrow deposit | [`85bbf685…`](https://preprod.cardanoscan.io/transaction/85bbf6858a4811ae1ac4205e8db5419c2f288e624e9df3e515820a6f5ab5e235) |
| Release while `Impaired` | No transaction: rejected during script evaluation |

The rejected release has no valid transaction hash because it was never
included in a block. This is evidence of a failed validation attempt, not a
confirmed transaction.

## Historical instance retained for inspection

`RIFT-HOUSE-001` reached confirmed `UnderReview` but is not the presentation
instance:

| Field | Value |
|---|---|
| Logical asset | `RIFT-HOUSE-001` |
| Challenge window | 1 hour |
| Script address | `addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr` |
| Policy ID | `68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff6` |
| Final observed state | `UNDER_REVIEW` with confirmed claim |

This instance was produced by a long-running frontend process whose compiled
validator predated the F2 validator change. A fresh current build does not
reproduce its historical script hash. It remains useful as independently
verified evidence, but it must not be presented as a deployment reproducible
from the current source.

## Verification procedure

1. Use the exact policy ID and asset reference for the chosen instance.
2. Run the independent verifier with a Cardano preprod provider.
3. Compare the returned UTxO datum and transaction inclusion against the links
   above.
4. Treat “submitted” as provisional until the transaction is found in a block.
5. For a new deployment, record the Git commit, blueprint hash, applied
   parameters, script address, policy ID, network, tool versions and every
   transaction hash before calling it reproducible.

## Scope boundary

This manifest covers deployed RIFT state and the credit-gate demonstration. It
does not claim a live multi-attester dispatch service, a lender integration,
automatic payroll, or a settlement path for terminal escrow funds. Those remain
documented product and engineering work.
