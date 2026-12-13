# RIFT — Adversarial FAQ

> These are adversarial judge questions, not decorative FAQ copy. Each answer is grounded in the specification, implementation, recorded preprod evidence or an explicitly stated limitation.

## Links

- GitHub document: [FAQ_ADVERSARIALES.md](https://github.com/annatchijova/rift/blob/master/docs/FAQ_ADVERSARIALES.md)
- Frontend source: [frontend/faq.html](https://github.com/annatchijova/rift/blob/master/frontend/faq.html)
- Live Vercel page: **ENLACE COMPLETAR — deploy pending**

## Questions and answers

### 1. Why Cardano specifically? Why not Ethereum, Solana or another blockchain?

Three properties of Cardano's eUTxO ledger match this problem directly. State lives in a specific output's datum rather than in global contract storage, so one UTxO is one asset's state machine. A native token identifies that output without any registry. And a reference input lets an unrelated contract read the state *without spending it*, so reading never contends for it.
The escrow demonstration exists because of the third: `rift_credit_gate` releases its own deposit while only reading RIFT's output, which stays available to every other consumer in the same block. This is an argument that the design fits here, not a claim that something comparable could not be built elsewhere — on an account-based chain it would be a storage read with a different concurrency story.

*Sources: Escrow reference-input rules · Business model §6*

### 2. Why does RIFT need a blockchain at all?

Because the parties disagree exactly when it matters. The platform, the inspector, the lender and the token holder have different interests at the moment a payment is due. Recording the determination and checking it inside the spending transaction gives them one record none of them operates, and makes the agreed eligibility rule enforceable even if the platform's own dashboard is offline or its operator would prefer it were not applied.

*Sources: Technical overview*

### 3. Why not use a traditional database with digitally signed inspection reports?

For a single operator, a signed-report database is cheaper and perfectly adequate. RIFT is not a better registry and does not claim to be.
The difference appears when an *external* protocol has to enforce the same rule in its own transaction. A database can be read, but it cannot be made a precondition of someone else's payment without that someone trusting its operator. In the recorded preprod run the escrow checks eligibility itself, on every release, with no operator in the loop.
The two are also not exclusive. The legal weight of an inspection comes from the signed document, not from the chain, so a plausible deployment has the attester sign the report with a real digital signature and commits the evidence reference to *that signed document*.

*Sources: Consumer contract · Legal recognition, business model §8*

### 4. What advantages does Cardano's eUTxO model bring to RIFT?

One UTxO per asset and one transition per transaction: the ledger model is already the state machine, so there is no shared storage write to serialise and no global state to reason about. Validation is also deterministic — a transaction's outcome is computable from the transaction and its inputs before submission, which is why the rejected release in the recorded run failed at evaluation and produced no transaction hash at all.

*Sources: State machine and redeemers*

### 5. How does RIFT benefit from Cardano's native assets and reference inputs?

The minting policy is one-shot: it requires a specific seed UTxO to be spent and a quantity of exactly one, so the asset's state output is identifiable by policy ID and token name without a registry and cannot be duplicated.
Reference inputs let a consumer authenticate and read that output in the same transaction that moves its own money. The escrow validator checks the policy ID, the token name and the logical asset id before it reads the datum, and never spends the output — so any number of consumers can read the same state concurrently.

*Sources: Uniqueness invariant · Escrow identity checks*

### 6. What value does RIFT bring to the Cardano ecosystem?

A reusable pattern — authorized determination, time-bounded state, enforcement by an unrelated validator — and a worked reference-input consumer other teams can copy, under Apache-2.0.
Scoped honestly: Cardano's own tokenized real-world-asset total is roughly US$55M, and no surveyed Cardano lending protocol currently accepts tokenized real estate as collateral. This is an early bet on a small on-chain market, not ecosystem impact already delivered.

*Sources: Market research (PDF) · Adoption risk*

### 7. What real-world problem does RIFT solve?

A tokenized asset's token keeps behaving as if nothing happened after the asset physically changes. A protocol keeps lending against a house that has burned down unless somebody with admin keys intervenes by hand — silently, and without a public process.
RIFT closes that gap by turning an authorized determination into a recorded state that other contracts check before they act.

*Sources: The problem, business model §1*

### 8. Has this problem actually occurred in existing tokenization markets?

Yes. RealT (Ethereum/Gnosis) paid dividends on roughly 400 Detroit properties the city sued over as uninhabitable; a court order eventually halted rent collection until the properties met code, and reporting found dividends still being paid on properties that had not collected rent in months. RealT entered voluntary liquidation in July 2026.
That failure was partly operational rather than purely informational, and the business model says so. What a verifiable on-chain state adds is that the gap becomes visible to anyone reading the chain, well before a lawsuit makes it visible.

*Sources: Sourced precedent · Market research (PDF)*

### 9. Why can't existing oracle solutions solve this problem?

A price oracle answers a question that has a public, continuously observable answer. “Is this building habitable?” has no such feed: it requires somebody qualified to go and look. An oracle design therefore has to either invent an automated judgment of the physical world or wrap a human judgment anyway.
RIFT does not try to be the thing that decides. It makes the human determination authorized, quorum- confirmed, time-bounded, challengeable and enforceable. The oracle problem is *moved, not solved* — the project states that as a risk rather than claiming otherwise.

*Sources: Risks, business model §8*

### 10. What makes RIFT different from a traditional asset registry?

A registry records. RIFT records and makes the record a spending condition for contracts that have no relationship with whoever operates it. In the recorded run the escrow reads the state as a reference input and refuses the release on its own.

*Sources: Escrow spending rules*

### 11. Can RIFT support assets other than real estate?

The contract encodes no notion of “house” and no event taxonomy. It carries a logical asset identifier, a state, and an opaque evidence reference, so the shape fits anything whose condition a qualified party can determine — vehicles, equipment, commodities in storage.
Nothing outside real estate has been modelled, tested or priced. Treat this as applicability of the design, not demonstrated support.

*Sources: Datum and parameters*

### 12. Why should financial protocols integrate RIFT instead of building their own solution?

For a protocol with a single issuer partner, building its own check is reasonable. The argument for a shared layer is that the same asset gets read by several protocols, each of which would otherwise maintain its own attester relationships and its own version of the truth.
That argument is not yet validated by an integration. No lending protocol has integrated RIFT. FluidTokens is a named, realistic candidate — a candidate, not a partner.

*Sources: Adoption risk and candidates*

### 13. Who determines what actually happened to a physical asset?

People, off-chain: a named set of attesters fixed at deployment, for example licensed inspectors or surveyors. The chain fixes who may claim, how many must confirm, how long a claim can be disputed, and what a final state blocks. It never evaluates the event itself.

*Sources: Actors*

### 14. What happens if an authorized professional makes a mistake?

One signature is enough to move the asset to `UNDER REVIEW`, so a mistaken report pauses payouts immediately. That cost is real and intended: pausing is cheap, settling is not.
Before the mistake can become final, a quorum must confirm it and a challenge window must elapse, during which a separate challenger quorum can reverse it. If nobody challenges, the error does become final — and `IMPAIRED` is terminal in this version. What makes that tolerable is professional and legal accountability, not cryptography.

*Sources: Dispute branches · Open finding F5*

### 15. What happens if multiple authorized professionals collude?

Then the recorded state is wrong, and no amount of code prevents it. There is direct precedent for this failure mode: in March 2025 a US$7M Polymarket market on a UMA optimistic oracle resolved “yes” with no such deal having happened, with users attributing roughly 25% of the deciding vote to a single holder.
That precedent is why finding F3 was closed first: reversing a confirmed claim now requires a `challengers` quorum deliberately disjoint from the `members` quorum that confirms it, so one group cannot both decide and police the decision. Collusion *within* the challenger set remains possible, as with any fixed committee. What bounds it is who sits on each quorum and their legal liability.

*Sources: F3 disposition and regression tests · Collusion risk*

### 16. What happens if nobody reports that an asset has been damaged?

The asset stays `ACTIVE` and dependent contracts keep releasing funds. RIFT records the latest authorized determination; it detects nothing by itself, and there is no monitoring component.
A real deployment therefore needs somebody accountable for inspections and a deadline for reporting an incident. That is the gap the proposed availability service addresses — and that service is a design with an off-chain prototype, not an operating network.

*Sources: Proposed availability service*

### 17. How are authorized professionals selected and held accountable?

Today, by whoever sets the validator parameters: `members`, `threshold`, `challengers` and `challenge_threshold` are fixed when the script is compiled, and changing any of them yields a different script.
Accountability is intended to rest on existing professional licensing and liability — in Argentina, for instance, bank and judicial appraisals already require a licensed architect, civil engineer or registered broker. There is no credential check in the protocol, no on-chain registry of attesters, and no errors-and-omissions insurance product covering on-chain signatures was found. This is an open gap, not a solved problem.

*Sources: Parameters · Attester supply risk*

### 18. How does RIFT address professional availability during major incidents?

With a proposed service, not with code. The design sets out regional staffed shifts with primary and relief professionals, an acknowledgment deadline per incident, escalation to relief when an offer goes unanswered, explicit recording of overflow when contracted slots are occupied, and a capped service credit for a missed covered response.
A deterministic off-chain planner exists with unit tests covering capacity, relief assignment, SLA boundaries, duplicate incidents and integer-cent payments. There is no on-chain roster, no payroll contract, no guarantee and no staffed network of inspectors.

*Sources: Proposed service design · Planner prototype*

### 19. Can a single participant permanently change an asset's condition?

No. A single member can open a review, which pauses operations. Reaching `IMPAIRED` requires `threshold` distinct member signatures on `QuorumConfirm`, and then a challenge window that must actually elapse before anyone can finalize.
The quorum check de-duplicates the member list and counts each member at most once whatever the transaction's signer list contains. The on-chain test `quorum_confirm_fails_below_threshold` exercises the lower bound.

*Sources: Invariant 4: no skipping the quorum*

### 20. Who can challenge a determination, and how is their independence maintained?

The configured `challengers` list, with its own threshold, deliberately disjoint from the attester quorum. `Dispute` branches on whether the claim is confirmed: withdrawing an unconfirmed proposal is an attester-quorum action, while reversing a *confirmed* claim requires the challenger quorum, and only before the deadline.
Two regression tests cover it: a full members quorum with zero challengers must fail on a confirmed claim, and a single challenger below threshold must fail. What the validator enforces is that the two sets authorize different actions. That the people behind those keys are genuinely unrelated is a deployment choice, not something code can check.

*Sources: F3 disposition*

### 21. Does RIFT guarantee that the underlying evidence is truthful?

No, and it does not try. The validator checks only that the evidence reference is non-empty, at proposal and again before confirmation. It does not check its length, its format, or that it is a hash at all — that is open finding F4.
If attesters supply a recognized content digest, anyone holding the evidence package can recompute the digest and compare it with the bytes in transaction history. That establishes a match to the referenced bytes and nothing more. The accuracy of the claim is the attesters' responsibility.

*Sources: Evidence references*

### 22. What role, if any, does artificial intelligence play in the determination process?

None in the decision path, by a boundary written before any tooling existed. AI tooling may extract evidence from submitted documents, hash it and record provenance, flag missing requirements and contradictions, and draft a *bounded* proposal. It may never confirm that an event occurred, sign, or submit.
The validator has no notion of an AI actor at all: authority is a key present in `members` or `challengers`, and nothing else.

*Sources: Tool authority matrix · Design principle*

### 23. What happens to deposited funds when an asset becomes impaired?

In the escrow demonstrated here, nobody can withdraw them. Release requires `ACTIVE`, and `IMPAIRED` is terminal, so the deposit stays locked indefinitely. That is documented as a limitation of the demonstration, and there is a real locked deposit on preprod illustrating it.
A lender adopting RIFT would have to write its own settlement terms — refund, insurance, liquidation — and implement that path before accepting funds. RIFT supplies the condition, not the settlement.

*Sources: Escrow spending rules · The locked second deposit*

### 24. Why are financial operations suspended while an asset is under review?

Because the alternative is paying out during exactly the window in which the asset's condition is in question. The gate succeeds only while the state is `Active`, so `UNDER REVIEW` refuses as well as `IMPAIRED`.
The cost is that one authorized signature can pause a payout. The mitigation is that the attester quorum can withdraw an unconfirmed proposal. Nothing prevents the same member from proposing again immediately — that is open finding R2-2, with no mitigation selected yet.

*Sources: Invariant 1 and finding R2-2*

### 25. What happens if a damaged property is repaired?

Nothing automatic, and nothing at all in this version: there is no transition out of `IMPAIRED`. `RECOVERED`, `RESOLVED` and `DESTROYED_WITH_RESIDUAL_RIGHTS` are named in the design notes and not implemented.
Adding one is a governance decision before it is a coding one: who may authorize a recovery, against what evidence, and with what challenge period.

*Sources: Open finding F5*

### 26. Can an impaired asset become active again?

Not in this version. An asset *under review* can return to `ACTIVE` — the attester quorum can withdraw an unconfirmed proposal, and the challenger quorum can reverse a confirmed claim before its deadline. Once finalized, no spend branch accepts `IMPAIRED` as a starting state.

*Sources: State machine*

### 27. Who decides whether an asset should be liquidated, compensated or recovered?

Not RIFT. Those are decisions of the financial contract and the legal agreement around it. RIFT answers one question — what state did an authorized quorum record, and when — and leaves what follows to whoever wrote the terms.

*Sources: Scope*

### 28. Does RIFT prevent financial losses?

No. It does not stop a building from burning and it cannot recover a loan already released. What it changes is *when* the consequence takes effect: a filed claim blocks operations from the moment it is authorized, and a confirmed determination keeps blocking them without any operator having to act.

*Sources: What this entry shows*

### 29. What happens to financial agreements that existed before an asset became impaired?

They are unaffected on-chain. The escrow specification states it plainly: the consumer does not revoke a transaction that was already confirmed before a later RIFT transition. In the recorded run the first release stands; only subsequent releases are refused.

*Sources: Consumer scope*

### 30. Who pays for RIFT, and why?

The proposed buyer is a tokenization platform's risk, operations or product lead, because the credibility of their own tokens is their problem to solve. Four groups benefit from the same state existing — platforms, lenders, attesters, investors — but only one has a reason to register an asset and pay for it. Confusing “who benefits” with “who buys” is how a narrow pitch turns into four vague ones.
This has not been validated: no customer interview and no pricing test has been done.

*Sources: Customer segments*

### 31. Why would anyone pay for information that is publicly available on-chain?

They wouldn't — and that is not what the fee is for. Nobody pays to query a RIFT asset's state; anyone can, for free, exactly the way the verifier on this site does.
The proposed fee is for *registering and operating* an asset against the protocol: running the attester relationship, keeping evidence and documents in order, carrying the quorum and challenger setup, and being the integration a lender's contract actually points at. The commercial opportunity is the service layer around an open protocol, not access to the protocol's output.

*Sources: The objection, answered*

### 32. How does RIFT generate revenue?

Five hypotheses, none priced or tested: a per-asset registration fee; a per-determination fee shared with the attesters who signed; an integration fee for protocols that gate on RIFT state; attester-network management; and an availability subscription for staffed regional shifts.
The first two map one-to-one onto transactions that already exist. The third needs the lending integration that does not exist yet.

*Sources: Revenue hypotheses*

### 33. What would it cost to onboard and maintain an asset?

There is no validated onboarding price. A pilot would record registration fees, staff time, professional fees and integration effort separately rather than as one number.
The illustrative US$2 per asset per month used in the business model is a recurring-service assumption, not a quote: at 1,000 assets it gives US$24,000 gross annually, before any cost.

*Sources: Illustrative economics*

### 34. Who is RIFT's first target customer?

A real-estate tokenization platform whose portfolio is already large enough that coordinating inspections is a staffed job, and which has at least one downstream consumer that would gate operations on the asset's state. Without that second party, the platform can keep a private registry more cheaply.

*Sources: Customer segments*

### 35. How large is the realistically addressable market?

Smaller than the figure usually quoted, and the correction is published rather than hidden. The commonly cited “US$4T tokenized real estate by 2035” is mostly tokenized *debt*, not assets on public chains, and is a 2035 projection.
The relevant current number is on-chain real-world assets excluding stablecoins, roughly US$38B (rwa.xyz via Coinpaprika, August 2026), of which real estate is a single-digit percentage alongside private credit and equities. Cardano's own total is around US$55M.

*Sources: Market research (PDF) · Market size, honestly scoped*

### 36. What existing operational costs could RIFT reduce?

The hypothesis is the manual coordination a platform already pays for: chasing inspection reports, reconciling them, and notifying downstream partners asset by asset.
Whether that cost is large enough to pay for is precisely what a pilot has to measure — against the platform's current dispatch process, with elapsed time from a signed determination to the first verifiable enforcement decision as the metric.

*Sources: Validation plan*

### 37. How would RIFT attract its first professional attesters?

By paying for availability separately from findings. The proposed design pays standby for holding a staffed shift and an intervention tariff for completed work, and keeps the same tariff, performance criteria and future eligibility whether the report finds damage, finds none, is inconclusive, or the professional recuses for a conflict.
That separation is deliberate: compensation must never reward a particular determination. No professional has been enrolled.

*Sources: Money and professional independence*

### 38. How would RIFT generate recurring revenue?

Through the per-asset service fee and the standby subscription rather than the per-determination fee, since a healthy portfolio produces very few determinations. A viable subscription has to fund the promised coverage even in a month with zero incidents — one of the economics the pilot is designed to test.

*Sources: Attester availability subscription*

### 39. What prevents an established tokenization platform from replicating RIFT?

Nothing technical, and the protocol is Apache-2.0, so they are free to. The defensibility, if any, is in the operational layer: attester relationships, credential and conflict checks, dispatch records, and the integration a lender's contract actually points at.
That is a service-moat hypothesis, not a demonstrated one.

*Sources: From demo to product*

### 40. Has customer demand or willingness to pay been validated?

No, and the business model opens by saying so. Market sizing, direct-competition and legal-weight figures *have* been checked, each against a dated and sourced number. Demand and pricing have not been tested with anyone.

*Sources: Status of the business model*

### 41. Does an on-chain determination have legal force?

By itself, no. No jurisdiction surveyed — Arizona, Tennessee, Wyoming, Switzerland, Singapore — gives a third-party-determined on-chain state legal force on its own. What they recognize is a blockchain-secured signature as an *electronic* signature, and that a contract term does not lose validity for being in a smart contract.
In Argentina a Cardano key's signature is an electronic signature under Ley 25.506, not a digital one (which requires a licensed certifier). The legal weight therefore has to come from a contract that names RIFT's state as a trigger, not from the chain.

*Sources: Legal recognition · Market research (PDF)*

### 42. How would RIFT interact with traditional property registries?

It does not, today. Cadastral and land-registry lookup is explicitly outside the contract. A registry record could be one of the documents an evidence reference commits to, but integrating with a registry as an authority is unexplored work.

*Sources: Deliberately outside Cardano*

### 43. Who is liable for an incorrect determination?

The attesters who signed it, under whatever professional liability regime applies to them. The contract records which keys signed and when, which makes the question answerable; it assigns no liability itself.
No errors-and-omissions insurance product covering on-chain signatures was found. Liability allocation is listed as part of the legal framework a product would need, and is not solved.

*Sources: Attester supply and liability*

### 44. How does RIFT protect sensitive evidence and personal information?

By keeping it off the chain. Only an evidence *reference* is recorded; the inspection report, photos and statements stay in whatever system the operator uses. The proposed availability service keeps names, contact details and addresses in access-controlled records.
What the chain does publish is which keys signed and when. That is pseudonymous, not anonymous, and a deployment should treat it as public.

*Sources: Evidence references · Dispatch records*

### 45. Can RIFT operate across different legal jurisdictions?

The protocol is jurisdiction-neutral: it knows keys, thresholds and deadlines. Everything that makes it *meaningful* is not — who counts as a licensed professional, what their liability is, and whether a contract naming the state as a trigger is enforceable. Each deployment would need those answered locally.

*Sources: Legal recognition*

### 46. How would RIFT integrate with existing insurance and inspection processes?

Not implemented. The closest working precedent for the shape is parametric insurance, where an agreed data point triggers a pre-agreed off-chain consequence.
A concrete mechanism worth validating with a lawyer: the attester signs the inspection report with a real digital signature from a licensed certifier, and the evidence reference commits to *that signed document* — so the Cardano signature proves in-protocol authorization while the document carries the legal weight.

*Sources: Proposed mechanism*

### 47. What has actually been demonstrated on Cardano preprod?

One instance, `RIFT-HOUSE-DEMO`, completed the full lifecycle on 2026-12-11: registration, escrow deposit, escrow release accepted while `ACTIVE`, attestation proposal, quorum confirmation, finalization to `IMPAIRED`, a second escrow deposit, and a release attempt the validator rejected during evaluation.
A second instance, `RIFT-HOUSE-001`, reached confirmed `UNDER REVIEW` and was not driven to completion. Every confirmed transaction is linked, stage by stage, on the overview page.

*Sources: Execution evidence · Recorded lifecycle, spec §8.4*

### 48. Can anyone independently verify RIFT's results?

Yes, with a preprod provider key and no wallet. A second implementation of state verification — `scripts/verify-preprod.mjs`, and the verifier page on this site — decodes the on-chain CBOR by hand and imports nothing from RIFT's off-chain library or from MeshJS.
It was built precisely so a reviewer does not have to trust this codebase's own reporting of its state.

*Sources: Open the verifier · Command-line equivalent*

### 49. What exactly does the independent verifier verify?

That a given asset unit is present at a given script address, and what its inline datum decodes to: asset id, state, evidence reference, requested state, confirmed flag and challenge deadline. Optionally it looks up transaction hashes and reports each one's block, slot and `valid_contract` status.
It relies on the provider you supply for its view of the ledger. It establishes nothing about the physical condition of any asset, and it does not replay the full history of transitions.

*Sources: Open the verifier*

### 50. Has multi-party signing been demonstrated with independent participants?

No. The validator enforces M-of-N and the on-chain unit tests exercise thresholds with fabricated signatories, but every recorded preprod run was signed by one wallet, and the local integration fixture assigns its single key both roles.
Collecting several members' signatures onto one transaction is not built. It is the first item on the validation list.

*Sources: Testing caveats · Next steps*

### 51. How does RIFT distinguish a submitted transaction from a confirmed transaction?

Deliberately and visibly, because the project got this wrong once. During the preprod run the frontend reported a quorum confirmation as “submitted” that never landed in a block — Lace's own UTxO cache had lagged — and it is absent from the chain. It is not part of that instance's real history, and the write-up says so.
The demo now shows each transaction's observed phase separately: Submitted when the wallet has sent it, Confirmed only once the provider reports it in a block, and Unknown if three minutes pass without that — never “confirmed” on the application's own say-so.

*Sources: The dropped transaction, spec §8.4*

### 52. Can the demonstrated results be reproduced from the published source code?

For `RIFT-HOUSE-DEMO`, the lifecycle can be reproduced by deploying a fresh instance from the published source; the historical transactions themselves obviously cannot be re-created.
`RIFT-HOUSE-001` is explicitly *not* reproducible from current `HEAD`: the long-running dev server that registered it held a validator build predating the F2 fix, so a current build derives a different script hash. That was confirmed by three independent derivations and is published as a finding rather than hidden.

*Sources: Build-drift finding, spec §8.5 · Deployment manifest*

### 53. Which components are covered by automated tests?

Local verification reports 30/30 Aiken on-chain checks — the asset state machine and the escrow consumer, including deadline boundaries, redeemer success and failure paths, two lovelace-drain rejections and empty-evidence rejection — and 13/13 offline off-chain tests (five contract tests, eight availability-planner tests).
A Yaci devnet lifecycle test covers register, release while active, reject under review, confirm, wait, finalize and reject while impaired. CI builds and tests both contract components and builds the frontend.

*Sources: Testing · CI workflow*

### 54. What remains outside the scope of the automated test suite?

The devnet end-to-end test is not run in CI, and without `yaci-devkit` installed `just test-integration` runs a smoke check and passes — so a green run on such a machine does *not* mean the end-to-end flow ran. Use `CARDANO_INIT_REQUIRE_DEVNET=1 just test-integration` to require a devnet.
Multi-signer thresholds are covered only by on-chain unit tests with fabricated signatories. A dispute confirmed in a block, late-dispute ordering, repeated re-proposals, distant deadlines, stake rewards and concurrent transaction ordering have no current-version evidence.

*Sources: Caveats on the evidence · Dated verification run*

### 55. Has RIFT been independently audited?

No external audit has been performed. Two internal red-team rounds were run and are published with their findings, dispositions and what is still open.
Two of the findings were converted into regressions that were observed failing before the fix and passing after it, rather than simply asserted fixed: R2-1 (a continuation could drain lovelace while keeping the state NFT) and R2-3 (an empty evidence hash could reach confirmation). An external reviewer also raised F6, which is confirmed by reading the validator but not yet exercised by a test.

*Sources: Red-team rounds*

### 56. What are the current technical limitations?

Published in full in section 8 of the specification. The main ones:
Beyond those: one asset per deployment, a single-signer demo quorum, and no real lending contract behind the financial-operation gate.

*Sources: Known limitations and open findings*

### 57. How would RIFT manage thousands of tokenized assets?

Not with the current deployment model. One asset per deployment: the quorum is pinned as validator parameters, so every asset is its own script with its own policy ID and address.
A product needs many assets under shared, updatable quorum settings — read from a settings contract rather than compiled in. That is named as required work, not as something already designed.

*Sources: From demo to product*

### 58. How would RIFT handle simultaneous incidents affecting multiple properties?

On-chain it is not the hard part: each asset is an independent UTxO, so concurrent transitions do not contend with one another.
The hard part is off-chain — having enough qualified people to respond. The availability design is built around exactly that case: relief professionals, overflow recorded explicitly when contracted slots are occupied, and a fixture for a regional event that takes primary and relief offline together.

*Sources: Acceptance fixtures*

### 59. How can professional capacity scale alongside asset registration?

Only by staffing it, which is a commercial problem rather than a protocol one. The proposed model sells staffed regional shifts with a stated maximum of concurrent inspections, so capacity is explicit and overflow is recorded rather than silently absorbed — a relief shift cannot also be sold as an extra guaranteed slot.
Whether standby pay can be funded in quiet months is one of the open economics.

*Sources: Capacity and overflow*

### 60. What happens when the protocol needs to be upgraded?

A changed validator produces a new script hash, a new policy ID and a new script address — and does *not* retire the old one. Previously registered instances keep the rules of their original policy.
Consumers must therefore pin the full native asset unit, and a deployment needs an explicit cutover decision naming the authoritative unit before a successor instance is opened. The specification sets out that procedure step by step.

*Sources: Consumer cutover*

### 61. What is required before a mainnet deployment?

At minimum: multi-party signing; an explicit decision on each open finding, especially the terminal `IMPAIRED` state and the repeat-proposal cycle; a maximum challenge-deadline horizon; a stake-credential policy and tested behaviour under transaction competition; a legal framework for attester liability; and an external security audit.
None of these is done. Nothing here should be deployed to mainnet in its current state.

*Sources: Open findings · From demo to product*

### 62. What would the first commercial pilot look like?

One platform, one inspection team and one downstream consumer. Measure the elapsed time from a signed determination to the first verifiable enforcement decision, compare it with the manual process, and ask the buyer to price the difference.
Alongside it, run the availability prototype against a real roster and record on-time acknowledgments, overflow, substitutions, missed coverage and total spend against the platform's current dispatch process.

*Sources: Validation plan · Pilot acceptance criteria*

### 63. What are the next development milestones?

Build multi-party signing so a real quorum can be demonstrated. Integrate with one lending or collateral contract on preprod — FluidTokens is the most realistic named candidate. Talk to tokenization platforms and inspectors to test the fee hypotheses before setting any price. And validate the digital-signature evidence mechanism with a lawyer before relying on it anywhere real.

*Sources: Next steps to validate*

### 64. If RIFT disappeared tomorrow, would the assets, their recorded states and their financial restrictions remain independently accessible and enforceable?

Accessible, yes. Enforceable, wherever a consumer contract is already deployed.
The asset NFTs, their datums and the full transaction history live on Cardano and are readable by anyone with a provider key and the published decoder. No RIFT service sits in that path — the verifier shares no code with the application precisely so that this is true. An already-deployed consumer such as the escrow keeps enforcing its rule, because the check lives in its own validator, not on a RIFT server.
What would stop is everything off-chain: new determinations, because there would be nobody coordinating attesters; new registrations; and the service layer the business model is actually about. The protocol is Apache-2.0, so somebody else could pick it up.

*Sources: Independent verifier · Command-line equivalent · Apache-2.0*
