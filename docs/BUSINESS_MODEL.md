# RIFT: business model

*[Español](MODELO_DE_NEGOCIO.md)*

> **Status of this document.** This is a proposed business model written for
> the hackathon, not a validated one. No customer interviews or pricing tests
> have been done. Market sizing, direct-competition and legal-weight figures
> *have* been checked, each against a dated, sourced number rather than
> invented -- see the
> [market research](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf),
> which also records where an initial hypothesis needed correcting. What
> *is* grounded beyond that research is the technical capability this model
> builds on, described in [`TECHNICAL.md`](TECHNICAL.md).

For the complete limitation register and pending validation work, see
[`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md). This document keeps the
commercial narrative focused on the buyer, the operational pain and the path
from the demonstrated prototype to a paying integration.

## 1. The problem

Real-world assets are being tokenized so they can be traded, financed or
used as collateral. The token is on-chain; the asset is not. When the asset
changes physically (a fire, a flood, a structural failure), the token does
not know. A protocol keeps lending against a house that has burned down,
unless someone with admin keys steps in by hand.

This already happened, and the scale is now measurable: RealT
(Ethereum/Gnosis) raised roughly $140M from 14,000-22,000 investors against
~700 Detroit properties, paying dividends on properties the city sued over
as uninhabitable -- reporting found dividends were still being paid on
properties that had not collected rent in months. A court-appointed
fiduciary took over in April 2026; RealT announced voluntary liquidation on
2026-07-02. The wind-down escrow reportedly holds about $640,000 --
roughly **$45 per investor** against the $140M raised, before any property
sale resolves (Cryptobriefing, 2026-07; cross-checked against Realopen's
2026 review). The failure was partly operational, not purely informational
-- but a verifiable on-chain state that financial contracts could check
would have made the gap visible well before a lawsuit did, and the
$140M-vs-$640K gap is what "the token kept trading after the asset stopped
being what it represented" costs in practice, not in theory.

The two usual answers both have a weakness:

| Approach | Weakness |
|---|---|
| A central operator flips a flag | One party decides, without a public process, and can do it silently |
| An oracle or AI "decides" what happened | The chain treats an automated judgment of the physical world as fact |

**Market size, honestly scoped.** The commonly cited "$4T tokenized real
estate by 2035" (Deloitte) is mostly tokenized *debt*, not assets on public
chains, and is a 2035 projection, not a current figure. The relevant number
for this pitch is on-chain real-world assets excluding stablecoins (~$38B,
rwa.xyz via Coinpaprika, Aug 2026), of which real estate is a single-digit
percentage alongside private credit and equities; Cardano's own RWA total
is roughly $55M. RIFT is a narrow, early bet on a market that is still
small on-chain, not a slice of a multi-trillion-dollar figure that mostly
does not exist on a public ledger yet. Full sourcing and the rest of the
checked hypotheses are in the
[market research](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf).

Sources cited in the research · [Deloitte](https://www.deloitte.com/global/en/insights/industry/financial-services/financial-services-industry-predictions/2025/tokenized-real-estate.html) · [Coinpaprika](https://coinpaprika.com/it/education/rwa-crypto-market-size/) · [Tokenance / Cardano Foundation](https://cardanofoundation.org/case-studies/tokenance) · [City of Detroit](https://detroitmi.gov/node/95631) · [Wyoming SF0125](https://www.wyoleg.gov/2019/Enroll/SF0125.pdf).

## 2. What RIFT offers

RIFT is a **state layer** for tokenized real-world assets. It does not decide
what happened in the world. It turns an **authorized, auditable
determination** into an **on-chain state** that other contracts must respect.

**The commercial novelty is not another price feed or an "AI oracle."** RIFT
governs asset state with an eUTxO consequence: a tokenized asset can move to
`UNDER_REVIEW` or `IMPAIRED` through a quorum and a challenge window, and a
downstream escrow or lending contract can refuse to proceed by reading that
UTxO as a `reference_input`, without spending or locking the state UTxO. The
novelty is making a change in the physical asset's condition legible to the
contracts that have economic exposure to it.

**Why now, in Cardano.** Cardano's tokenized RWA market is still only about
US$55M and Cardano lending is about US$34M in TVL; no surveyed lending
protocol accepts tokenized real estate as collateral. That small market is
the opportunity, not a reason to claim adoption that has not happened: the
missing layer is a credible, verifiable asset state that lenders, trustees
and secondary markets can check before they act. RIFT's first proof is the
state transition and reference-input consumer; the first real integration
still has to be built.

- **Who determines:** a named set of attesters (for example licensed
  inspectors or surveyors), by quorum.
- **How:** a public process on-chain: claim with an evidence hash, quorum
  confirmation, challenge window, then finality.
- **What follows:** the asset's state (`ACTIVE`, `UNDER_REVIEW`, `IMPAIRED`)
  gates what financial contracts may do with it.

> The chain never decides what happened in the world. It decides what follows
> once an authorized determination says what happened.

## 3. How value flows

```mermaid
flowchart LR
    OWN["Asset owner /<br/>tokenization platform"]
    ATT["Attesters<br/>inspectors, surveyors"]
    RIFT["RIFT state layer<br/>on Cardano"]
    FIN["Financial protocols<br/>lenders, marketplaces"]
    INV["Investors /<br/>token holders"]

    OWN -- "registers asset,<br/>pays registration" --> RIFT
    ATT -- "signed determinations" --> RIFT
    RIFT -- "fee share per<br/>determination" --> ATT
    RIFT -- "verified asset state<br/>readable by any contract" --> FIN
    FIN -- "integration / usage fee" --> RIFT
    FIN -- "collateral with a<br/>verifiable state" --> INV
```

## 4. Customer segments and value proposition

Four groups benefit from RIFT. Only one of them is the buyer: a
tokenization platform's risk, operations or product lead is who signs up
and pays, because losing credibility on their own tokens is *their*
problem to solve. Lenders, attesters and investors benefit from the same
state existing, but none of them has a reason to be the one who registers
an asset and pays for it -- confusing "who benefits" with "who buys" is
how a narrow pitch turns into four vague ones.

**Beachhead.** Start with a real-estate tokenization platform or trustee that
already coordinates periodic inspections and needs a downstream financial
protocol to verify `ACTIVE` before releasing funds. In Argentina, a structure
operating within the CNV sandbox (for example, the frameworks associated with
RG 1069/1081) is a concrete discovery path, not a claim of regulatory
approval. The first integration candidate is a Cardano P2P lending or
collateral protocol such as FluidTokens; it is a candidate, not a partner.
This gives RIFT one buyer, one operational pain and one measurable contract
boundary instead of trying to sell to every RWA participant at once.

| Segment | Their problem | What RIFT gives them |
|---|---|---|
| **Tokenization platforms** (real estate first) -- **the buyer** | Their tokens lose credibility if they can't reflect what happens to the asset | A standard, auditable state for every asset they issue |
| Lenders and DeFi protocols accepting RWA collateral | They can't see physical damage and must trust an operator | A state their contract can check: no `ACTIVE`, no operation |
| Attesters (inspectors, surveyors, adjusters) | Their reports live in PDFs nobody can act on automatically | Paid work whose signature has a direct, recorded on-chain effect |
| Investors / token holders | They can't verify how a decision about the asset was made | A public trail: who claimed, against which evidence, who confirmed, when |

## 5. Revenue hypotheses

None of these is priced or tested. They are the options the architecture
supports, ranked by how directly they follow from what exists today.

1. **Per-asset registration fee.** Paid by the platform when an asset is
   registered (`Register`). Maps one-to-one to an existing transaction.
2. **Per-determination fee.** Charged for each completed review (propose →
   confirm → finalize or dispute), with a share paid to the attesters who
   signed. Maps to existing transactions; the fee split is not implemented.
3. **Integration fee for financial protocols.** For lenders and marketplaces
   that gate operations on RIFT state. Requires the real lending integration
   that does not exist yet (see §7).
4. **Attester network management.** Onboarding, credential checks and
   accountability for the attester pool. A service business around the
   protocol, not part of the contract.

5. **Attester availability subscription.** A platform can pay for staffed
   regional shifts with qualified primary and relief professionals, response
   deadlines, capacity limits and a service-credit rule for missed coverage.
   Standby pay compensates availability, intervention pay follows completed
   work, and neither depends on whether the resulting determination says
   `Impaired` or `Active`. The off-chain planner in
   `off-chain/src/attester-availability.ts` is the first prototype of this
   service. It does not yet create an on-chain roster, payroll or guarantee.

The availability service answers a commercial question the public state cannot
answer by itself: who has agreed to respond when several properties need an
inspection at the same time? The pilot should measure on-time acknowledgments,
overflow demand, substitutions, missed coverage, response-to-determination time
and total spend against the platform's current dispatch process.

**Expansion path: reserved professional capacity.** Part 2 extends the
availability service from a staffed roster into a bounded capacity product.
The buyer reserves a defined number of inspection or response units for a
future regional window, with a price, qualification class, maximum concurrent
cases, acknowledgment SLA and named primary and relief coverage. Capacity can
be pooled across professionals who accepted the same terms, so the buyer
secures readiness without employing every specialist full time or negotiating
from scratch during an incident. If demand changes, an unused reservation can
be reassigned before expiry under the agreed rules; it is not an automatic
resale or refund.

This is a second product, not a claim about what the validator already does.
The current off-chain planner models shifts, capacity, relief, overflow and
finding-independent pay. A future service could add a reservation ledger,
dispatch receipts and a capped service credit for a missed covered response.
It must not turn availability, collateral or a missed SLA into an automatic
`IMPAIRED` determination: dispatch and asset condition remain separate
records and decisions.

**The cleanest first charge.** Charge the platform for asset onboarding and
ongoing availability/operations, not for the event that discovers impairment.
A healthy portfolio may have few or no deterioration events, while the
inspection itself is a professional cost paid through the operating
arrangement. A registration or per-asset subscription makes the buyer pay for
the standing service it receives; a determination fee can remain a measured,
secondary option, and an integration fee can be added when a lender actually
uses the state. No price is validated yet, and the pilot should measure
registration, staffing, professional work and integration separately.

**On pricing the determination fee.** A professional appraisal/inspection
costs roughly $300-500 in the US (or ARS 80,000-250,000 in Argentina) --
that is the attester's own cost of doing the physical work, not a ceiling
RIFT's fee should compete with. A closer reference point is what an oracle
charges for a verified on-chain report: Chainlink Functions runs $0.03-$4
per request; a Cardano pull-oracle example (Charli3) is on the order of a
few ADA per aggregated request. RIFT's own fee should be a small fraction
of the attester's inspection cost, likely charged to the platform at
registration (where it is already absorbing 3-10% listing fees) rather than
per-determination to the asset owner. None of this is validated pricing --
it is a sizing exercise from comparable fees, not customer-tested demand.

**Illustrative scenario, not a forecast.** A flat per-asset subscription at
registration shows the shape of the revenue, not a validated number:

| Assets under management | At US$2/asset/month | Annual revenue |
|---:|---:|---:|
| 1,000 | US$2,000/mo | US$24,000 |
| 10,000 | US$20,000/mo | US$240,000 |
| 50,000 | US$100,000/mo | US$1,200,000 |
| 100,000 | US$200,000/mo | US$2,400,000 |

This is hypothetical gross revenue, not a forecast: price, costs and actual
willingness to pay are still unvalidated (§9). It would have to earn its
keep through the ongoing service around the open protocol -- monitoring,
notifications, attester-pool management, document handling, support and
integration maintenance -- not from the per-asset fee alone.

**The obvious objection, answered.** If RIFT's state is public on Cardano,
why would anyone pay to read it? They wouldn't -- and that is not what the
fee is for. Nobody pays to *query* a RIFT asset's state; anyone can, for
free, the way `scripts/verify-preprod.mjs` does. The fee is for
*registering and operating* an asset against the protocol: running the
attester relationship, keeping evidence and documents in order, carrying
the quorum/challenger setup, and being the integration a lender's contract
actually points at. The commercial opportunity is the service layer around
an open protocol, not access to the protocol's output.

## 6. Why on Cardano, and why on-chain at all

- **Deterministic enforcement.** A validator either accepts or rejects; no
  operator can quietly override a final state.
- **Composability.** The state lives in a UTxO datum, so any other contract
  can require it in the same transaction.
- **Audit trail by construction.** Each claim, confirmation and dispute is a signed
  transaction with a timestamp and an evidence hash.
- **eUTxO fit.** One UTxO per asset, one state transition per transaction:
  the model matches a state machine closely.

## 7. From demo to product

What exists today and what a paying customer would need:

| Exists (hackathon) | Needed for a product |
|---|---|
| State machine `ACTIVE → UNDER_REVIEW → IMPAIRED`, on-chain tests, devnet end-to-end test | `RECOVERED` and other exit states; `IMPAIRED` is terminal today |
| M-of-N quorum check in the validator | Multi-party signing flow: each attester signs from their own wallet |
| A modelled financial operation that is gated | A real lending or collateral contract that reads RIFT state |
| One asset per deployment | Many assets under shared, updatable quorum settings |
| F1 mitigated for one proposal; a member can immediately re-propose (R2-2). F3 is partially addressed: confirmed claims use a separate challenger quorum, but key-list disjointness is not enforced. Open F4–F5 and R2-2, R2-5–R2-7 ([`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)) | Controls for repeat proposals, deadline horizon, legacy policies and stake/reward routing |
| — | Legal framework: attester liability, recognition of the on-chain state by courts and registries |

## 8. Risks

- **The oracle problem is moved, not solved.** RIFT makes the determination
  process accountable; it does not make attesters honest. Collusion within a
  quorum is a real risk, mitigated only by who is chosen and by legal
  liability, not by code. There is direct precedent for this failure mode:
  in March 2025 a $7M Polymarket (UMA optimistic-oracle) market on a
  US-Ukraine minerals deal resolved "yes" with no such deal having happened,
  with users attributing roughly 25% of the deciding vote to a single
  holder. That precedent exposed the authority-collapse problem that F3 was
  meant to prevent. The current validator no longer uses one authorization
  rule for every dispute: withdrawing an unconfirmed proposal uses
  `members`/`threshold`, while reversing a confirmed claim before its deadline
  uses `challengers`/`challenge_threshold`. The validator still does not check
  that the two key lists are disjoint (`spec/rift.md`, F3), so independence is
  configured and accountable outside the code, not guaranteed by it. Collusion
  *within* the challenger set is possible too,
  same as for any fixed committee. This is not a one-off: price/oracle
  manipulation attacks on DeFi protocols went from 12 in all of 2025 to 32
  in 2026 through early September -- nearly tripling in eight months, and
  now roughly 1 in 8 crypto hacks versus 1 in 17 back in 2022 (TRM Labs data,
  reported via shattered.io, 2026-09). The authority-collapse class of bug
  F3 addresses is a growing, not shrinking, share of how DeFi actually loses
  money.
- **Legal recognition.** An on-chain `IMPAIRED` state has effect only on
  contracts that choose to read it. Its weight outside the chain depends on
  contracts and jurisdictions. No jurisdiction surveyed (Arizona, Tennessee,
  Wyoming, Switzerland, Singapore) gives a third-party-determined on-chain
  state legal force by itself; what they recognize is a blockchain-secured
  signature as an electronic signature, and a contract term does not lose
  validity for being in a smart contract. In Argentina, a Cardano key's
  signature is an electronic signature under Ley 25.506, not a digital one
  (which requires a licensed certifier) -- so the legal weight has to come
  from a contract that names RIFT's state as a trigger, not from the chain
  itself. A concrete mechanism worth validating with a lawyer: the attester
  signs their inspection report with a real digital signature (licensed
  certifier), and `evidence_hash` commits to *that signed document* --
  the Cardano signature then only proves in-protocol authorization, while
  the document itself carries the legal weight. Parametric insurance is the
  closest working precedent for this shape (an on-chain data point
  triggering a pre-agreed off-chain consequence, e.g. Arbol's
  blockchain-based reinsurance triggers).
- **Adoption.** The value grows with the number of financial protocols that
  read RIFT state; a single integration is the first milestone. No Cardano
  lending protocol surveyed currently accepts tokenized real estate as
  collateral. The most realistic first integration found: **FluidTokens**
  (Cardano P2P lending accepting NFTs as collateral, ~$2.3M TVL) -- a RIFT
  state NFT could plausibly serve as that collateral, with the loan
  contract reading RIFT's state as a reference input exactly as
  `rift_credit_gate` already demonstrates. Liqwid's proposed (not confirmed
  live) RWA market is a second candidate.
- **Attester supply.** The model needs professionals willing to sign on-chain
  and paid enough to do it. In Argentina, bank and judicial appraisals
  already require a licensed professional (architect, civil engineer, or
  registered broker) -- that existing licensing and liability regime, not a
  new on-chain-specific credential, is what would make an attester
  accountable. No errors-and-omissions insurance product covering on-chain
  signatures was found; this is an open gap, not a solved one.

## 9. Next steps to validate

1. Build multi-party signing, so a real quorum can be demonstrated.
2. Integrate with one lending or collateral contract on preprod -- FluidTokens
   is the most realistic concrete candidate found (see §8).
3. Talk to tokenization platforms and inspectors to test whether the fee
   hypotheses in §5 hold, before setting any price.
4. Validate the digital-signature evidence mechanism (§8) with a lawyer
   before relying on it in any real deployment.

*Market, pricing, legal and competitive claims in this document come from
research into comparable markets and named sources, not from RIFT's own
data -- see the team's internal research notes for citations. Anything not
cited here should be treated as a hypothesis, not a validated fact.*
