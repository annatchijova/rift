# RIFT use cases and expansion paths

RIFT is not limited to real estate. It is a state and risk layer for tokenized real-world assets whose physical condition can change after issuance.

The tokenization platform, cooperative, lender or asset operator may already have its own economic token. RIFT does not replace that issuance. It registers a linked asset identity, records authorized condition determinations and exposes a state that integrated financial contracts can consult.

## The common business flow

1. An organization already tokenizes, finances or tracks an identifiable real-world asset.
2. The organization registers the asset in RIFT and links its external identifier to the RIFT instance.
3. Authorized professionals submit determinations with references to supporting evidence.
4. The asset moves through `ACTIVE`, `UNDER_REVIEW` and, when the protocol confirms the condition, `IMPAIRED`.
5. A lender, escrow or other consumer contract reads the state before releasing or accepting funds.
6. Investors, counterparties and auditors can independently inspect the recorded state and transaction evidence.

RIFT therefore addresses the operational gap after tokenization: keeping the financial meaning of an asset aligned with the latest authorized recorded determination about its physical condition.

## Use case 1: tokenized real estate

### The building burned down

A tokenization platform has issued 2,000 investment tokens representing economic rights connected to a building. The tokens, distributions and investor accounts continue to exist on-chain even if the building is damaged.

The platform registers the building in RIFT. A lender or escrow contract checks the RIFT state before releasing a loan or allowing a collateral withdrawal.

- `ACTIVE`: the integrated operation can proceed.
- `UNDER_REVIEW`: a reported incident has triggered a preventive hold while authorized professionals evaluate it.
- `IMPAIRED`: the condition was confirmed under the configured quorum and challenge rules.

RIFT does not decide whether the building burned down and does not replace the tokenization platform, the insurer or the lender. It records who was authorized to make the determination, what evidence was referenced, what challenge process applied and what consequence an integrated contract should enforce.

## Use case 2: tokenized grain used as collateral

### The silo was flooded

A cooperative stores grain in a silo, and a tokenization platform issues tokens representing that inventory. A lender accepts the tokens as collateral for a credit line.

RIFT does not issue the grain tokens. It registers the identifiable lot and supplies a state that the lender's financial contract can consult.

1. The lot is registered as `ACTIVE`.
2. The lender can release funds while the integrated state check passes.
3. Flooding, contamination or another incident puts the physical grain at risk.
4. An authorized agronomist, grain inspector or laboratory submits a determination and evidence reference.
5. The lot enters `UNDER_REVIEW`, so new integrated releases can be blocked while the claim is evaluated.
6. After quorum confirmation and the challenge period, the lot either returns to `ACTIVE` or becomes `IMPAIRED`.

This example shows why RIFT is not a real-estate-only product. Agriculture is a particularly fertile expansion path: physical incidents can affect many assets at once, financial eligibility can change quickly, and organizations may need a pre-arranged regional network of agronomists, inspectors, drone operators and laboratories.

The agricultural opportunity is a business hypothesis, not a claim that RIFT has already built an agricultural dispatch network or validated willingness to pay. The current Attester Availability component is a deterministic off-chain prototype. A future agricultural product could combine regional capacity reservations, response-time commitments, backup assignments, finding-independent compensation and RIFT state transitions.

## Why the same protocol matters across sectors

The incident changes, but the coordination problem remains recognizable:

| Sector | Tokenized or tracked asset | Example incident | Financial consequence |
|---|---|---|---|
| Real estate | Property interests | Fire, structural damage or occupation | Lending, collateral or distribution hold |
| Agriculture | Grain inventory or warehouse receipts | Flooding, contamination or crop damage | Credit-line, warehouse-release or insurance decision |
| Infrastructure | Equipment or project interests | Failure, closure or destructive event | Financing, milestone or maintenance decision |
| Industrial assets | Machinery or inventory | Breakdown, contamination or loss | Collateral eligibility or payment hold |

These are expansion paths, not additional features claimed as implemented in the submitted prototype. The same RIFT pattern can be adapted when the consumer contract, authorized professionals, evidence rules and economic resolution are defined for the relevant domain.

## What a future customer would buy

The public datum is not the whole service. A customer could pay for the operating layer around it:

- asset onboarding and linkage to the customer's existing identifiers;
- regional professional availability and incident dispatch;
- evidence intake, monitoring and notifications;
- integration adapters for lending, escrow or marketplace contracts;
- independent verification and audit support;
- domain-specific resolution procedures after a confirmed impairment.

The first product experiment should measure the time between an authorized determination and the application of its financial consequence, together with the cost and response time of the manual process it replaces.

See [`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md) for the current prototype boundary and proposed resolution paths.
