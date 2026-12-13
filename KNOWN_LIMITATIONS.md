# RIFT: known limitations and open validation work

This is the visible limitation register for RIFT. It is linked from the README, the business model and the technical overview so that the main project narrative can explain the value first without hiding unresolved work.

The normative technical record remains [`spec/rift.md` §8](spec/rift.md#8-known-limitations-and-open-findings), and the consolidated adversarial review is in [`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md). This document is an index and a reader-friendly summary, not a replacement for either source.

## What is implemented

- The RIFT asset state machine and the escrow consumer are implemented on Cardano.
- A preprod lifecycle demonstrates an accepted withdrawal while `ACTIVE` and a rejected withdrawal after the asset becomes `IMPAIRED`.
- An independent verifier reads the deployed state without RIFT's off-chain SDK or a connected wallet.
- Attester availability exists as a deterministic off-chain prototype covering regional capacity, relief assignment, SLA boundaries, overflow and finding-independent pay.

## Technical scope still bounded by the hackathon

- The escrow consumer models the financial gate; there is no production lending, collateral or mortgage integration.
- The quorum is fixed as validator parameters and the demo uses one wallet with `threshold = 1`; a multi-wallet signing hand-off is not implemented.
- One asset is deployed per script instance rather than many assets under shared, updatable settings.
- Recovery states, valuation, photo or document authenticity, land-registry integration and insurance are not implemented.
- The attester-availability prototype is not a staffed professional network, an on-chain reservation market or a service guarantee.

## Open protocol findings

- **F1 / R2-2:** a quorum can withdraw an unconfirmed proposal, but one member can immediately propose again and re-lock the financial gate.
- **F3:** confirmed claims use a separate challenger quorum, but the validator does not enforce that challenger keys are disjoint from attester keys. Independence remains a deployment and accountability choice.
- **F4:** evidence references must be non-empty but remain opaque; format and content require independent consumer checks.
- **F5:** `IMPAIRED` is terminal in this version. Recovery or resolution requires a separate state and authorization design.
- **F6:** if the quorum never reaches the required threshold, an asset can remain `UNDER_REVIEW` indefinitely with no automatic abstention path.
- **R2-5:** the challenge deadline has no maximum horizon.
- **R2-6:** a new script hash does not retire previously deployed policies; consumers need an explicit migration and cutover plan.
- **R2-7:** registration stake-credential and concurrent-spend hygiene require a deployment policy and current-version chain evidence before financial integration.

Resolved findings are also recorded rather than silently omitted: R2-1 fixed full-value/lovelace preservation, and R2-3 fixed empty-evidence proposals. See the specification for test names and evidence scope.

## Business and legal validation still required

- No customer interviews or pricing tests have been completed.
- The first buyer is hypothesized to be a tokenization platform's risk, operations or product lead.
- The commercial value is expected to come from operating the service around an open state protocol: onboarding, professional availability, dispatch, monitoring, alerts and integrations.
- The prototype has not yet demonstrated a staffed attester network, a real lender integration or measurable savings against a manual process.
- The legal force of an `IMPAIRED` state depends on the contract and jurisdiction that adopt it; the chain does not create legal truth by itself.
- A terminal blocked deposit requires a protocol-specific economic resolution such as recovery, liquidation, indemnity or contractual allocation. That resolution is outside the current escrow demo.

These gaps define the next validation work. They do not negate the demonstrated capability; they define what must be proven before a production deployment.

## Proposed resolution paths

The following are engineering and commercial paths for addressing the current boundary. They are not claims that the work is already implemented.

| Current boundary | Proposed resolution path | Evidence still required |
|---|---|---|
| No production lending or collateral integration | Pilot with one tokenization platform and one lender; publish an adapter contract and a complete integration trace | Real counterparty, deployed adapter, failure and migration tests |
| One wallet and `threshold = 1` in the demo | Coordinate independent wallet signers, configure disjoint roles and publish a multi-party lifecycle | Multiple wallets, quorum evidence and an independently reproduced challenge |
| Attester Availability is not an operating network | Turn the deterministic planner into a managed regional capacity service with reservations, SLA deadlines, relief assignments and finding-independent compensation | Onboarded professionals, dispatch records, response-time metrics and pricing tests |
| `IMPAIRED` is terminal and escrow funds need resolution | Add domain-specific recovery, liquidation, indemnity or contractual settlement states in the consuming protocol rather than implying that RIFT alone resolves the economics | New state machine, legal review, redeployment and end-to-end settlement evidence |
| Evidence references are opaque | Define an evidence envelope with content hashes, timestamps, issuer credentials and independent consumer checks | Interoperable schema, tamper tests and an independent verifier implementation |
| Shared registry, migration and script retirement are not implemented | Introduce a versioned registry or factory with explicit consumer cutover and migration policies | New validator design, migration rehearsal and evidence across versions |
| Agriculture is an expansion hypothesis | Run a pilot with a cooperative, insurer or agricultural finance platform around tokenized grain or another identifiable lot | Interviews, regional capacity data, incident simulation and willingness-to-pay results |
| No measured savings against manual coordination | Baseline email, spreadsheet and private-dashboard workflows, then measure time-to-determination and time-to-financial-consequence | Repeated operational trials and customer-approved metrics |

Prior projects can reduce implementation risk without being presented as RIFT functionality. MUSTER demonstrates deterministic professional-capacity reservation patterns; PROOF, VÉRTICE and VELO provide related independent-verification experience. Those systems are separate repositories. Their relevant modules would need to be adapted, integrated and retested against RIFT's own contracts and evidence model.

For the cross-domain expansion examples, see [RIFT use cases and expansion paths](docs/USE_CASES.md).
