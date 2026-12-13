# RIFT red-team rounds

This document records the security review rounds that informed the current
RIFT implementation. It separates observations from hypotheses and records the
scope of each verification. An Aiken evaluator result is evidence about the
validator model. It does not establish transaction ordering or provider
behavior on a Cardano network. The local Yaci checks are reproducible devnet
evidence. Preprod deployment and live-wallet behavior remain deployment work.

## Round 1 — state-machine and authorization review

The first review examined the RIFT asset state machine, its financial-operation
gate, deadline handling, evidence field, and deployment assumptions. It
identified the following findings and design limitations.

| Finding | Observation and disposition |
|---|---|
| F1 | A single unconfirmed proposal could keep the financial gate closed. The quorum can now withdraw an unconfirmed proposal. Immediate re-proposals by one member remain R2-2. |
| F2 | The original review reported that `Dispute` had no deadline check. The current script closes confirmed disputes at the challenge deadline. The exact boundary is covered by unit tests and the off-chain builder. |
| F3 | Confirmation and dispute used the same member list and threshold -- an authority-model limitation, not an independently demonstrated bypass. Partially addressed: `Dispute` requires a separate `challengers`/`challenge_threshold` quorum to reverse a confirmed claim. Round 3 below reopened it: the validator does not check that the two key lists are disjoint, so independence is configured, not enforced. |
| F4 | Evidence is a non-empty opaque byte string. Format, content addressing, and correspondence to external evidence are not validated. |
| F5 | `Impaired` is terminal in the current protocol. Recovery authority and conditions are unspecified. |
| R2-2 | After quorum withdrawal, a member can propose again immediately. No cooldown, proposal quorum, or bond policy has been selected. |
| R2-5 | A finite deadline is required, but the validator does not impose a maximum horizon. |
| R2-6 | A new script policy does not retire an older policy. Consumers must pin the full native asset unit and define a deployment cutover. |
| R2-7 | Registration does not constrain the stake credential. A concurrent-spend race was considered plausible but was not demonstrated on a chain. |

The complete current dispositions are maintained in [the protocol
specification](../spec/rift.md#8-known-limitations-and-open-findings).

## Round 2 — adversarial regression review

Round 2 converted the two concrete value and evidence concerns into regressions.

### R2-1 — continuation value preservation

The validator previously relied on an asset comparison that did not establish
equality of the complete `Value`. The red-team regressions demonstrated that a
continuation could remove lovelace while retaining the state NFT. The fix made
`continuation_matches` compare the complete input and continuation value.

The regressions cover both an intermediate financial-operation transition and
finalization. They were observed failing before the guard and passing after it.
The fix is in [`0ab88e5`](https://github.com/annatchijova/rift/commit/0ab88e5).

### R2-3 — empty evidence

The proposal path previously accepted an empty evidence hash. The regression
now requires a non-empty value. This check establishes presence only. It does
not establish evidence format, content, or authenticity. That remaining scope
is F4.

### F1 — withdrawal behavior

The quorum can withdraw an individual unconfirmed proposal when the threshold
signs `Dispute`. This removes the stuck proposal case for that instance. The
same member can immediately submit another proposal, so the repeat cycle is
still open as R2-2.

## Follow-up verification — current policy and consumer identity

The follow-up review began from the value and evidence fixes and checked the
current off-chain lookup behavior. `getAssetUtxo` selects by the complete native
asset unit, including policy ID and token name. The added test targets two
synthetic policies with the same logical asset identifier.

**Test-fixture qualification:** the mock calls `fetchAddressUTxOs(later.address)`
but returns an `earlierUtxo` whose output address is `earlier.address`. That
mock response does not model a normal address-scoped provider query. The test
exercises the full-unit filter over its mocked list; it does not demonstrate a
wrong-deployment lookup through a realistic provider response. This is a test
quality gap, not an observed production bypass. A more representative fixture
would put a different-policy asset at the queried address.

The follow-up also documented a cutover procedure for existing deployments.
Older policies remain live and must be identified explicitly by network, policy
ID, token name, script address, and original parameters. This work is in
[`78fac30`](https://github.com/annatchijova/rift/commit/78fac30).

## Deadline boundary review

The deadline review resolved F2 for new policies. Confirmed disputes require a
finite upper validity bound strictly before the challenge deadline. An upper
bound equal to the deadline, a later bound, or an unbounded interval is
rejected. Finalization begins at the deadline. Unconfirmed proposals retain
the separate quorum-withdrawal rule.

The boundary and its equality case are covered by Aiken tests. The off-chain
builder rounds the validity bound to the chain's second-based interval. The
change is in [`aeb1ba7`](https://github.com/annatchijova/rift/commit/aeb1ba7).

## Composability review

The current branch adds a separate `rift_credit_gate` consumer. Its release
redeemer reads the RIFT UTxO through `reference_inputs` and requires all of the
following.

- The reference carries the configured policy ID and token name.
- The reference is at the expected RIFT script credential.
- The inline datum has the configured logical asset ID and state `Active`.
- The configured beneficiary signs.
- Exactly one consumer script input is spent and its full value is paid to the beneficiary.

The current Aiken unit tests reject `UnderReview`, `Impaired`, a wrong NFT, a
missing reference, a wrong script address, a missing beneficiary signature, and
multiple consumer inputs. `spec/rift.md` section 8.2 reports an earlier Yaci
integration run that accepted an Active release of a 3 ADA escrow, rejected
release during review, finalized the RIFT state, and rejected release after
impairment. That earlier result was not rerun in this review; see the
verification limits below. The same record reports that the RIFT reference UTxO
remained available after the Active consumer transaction. This is a composability
demonstration, not a complete lending protocol. The implementation is in
[`cb48ae9`](https://github.com/annatchijova/rift/commit/cb48ae9).

## Current-session audit addendum -- 2026-12-11

### Scope and threat model

This review examined local `master` at `30934e8`, including the deadline fix
(`aeb1ba7`), Preprod/frontend changes (`5be1d40`), credit-gate consumer
(`cb48ae9`), and policy-scoped lookup test (`fcde0fa`). No validator, off-chain,
or frontend implementation code was changed as part of this review.

The attacker may construct and submit arbitrary transactions, choose validity
intervals, and use keys they control; an authorized member may misuse its
proposal authority. The attacker cannot forge a configured RIFT policy NFT,
keys they do not control, or change the deployed validator. Consensus attacks,
wallet compromise, transaction ordering guarantees, and Preprod operation are
out of scope.

Evidence labels used here: **CODE FACT** means directly visible in current
source; **PLAUSIBLE HYPOTHESIS** means a predicted effect not run in the current
revision; **CONFIRMED BY INDUCTION** means an executed check produced the stated
result; **FALSIFIED** means an executed check rejected the predicted effect.
Aiken evaluator results apply to the validator model, not to a live chain.

### Historical round-two findings and present disposition

| ID | Severity / bucket | Disposition and evidence level |
|---|---|---|
| R2-1 | Medium / vulnerability | Fixed in `0ab88e5`. The old evaluator PoC reported a continuation that retained the NFT while reducing lovelace. Current `continuation_matches` compares the complete `Value`; the drain regressions are included in the passing Aiken suite. Historical induction is not a current-chain result. |
| R2-2 | Medium if a member is adversarial / authorized-member availability | Open. The old evaluator PoC reported that quorum withdrawal can be followed by a one-member re-proposal. Current code still requires one signer to propose and `threshold` signers to dispute (**CODE FACT**); this exact sequence was not rerun against `30934e8`, so the current-version effect remains a **PLAUSIBLE HYPOTHESIS**. |
| R2-3 | Low / input validation | Fixed. `ProposeAttestation` rejects empty evidence and the current Aiken suite passes. Non-empty evidence remains opaque; see F4. |
| R2-4 | Low / deadline enforcement | Fixed for new policies. `Dispute` checks a finite upper bound strictly before the confirmed deadline; boundary, inclusive-deadline, late, and unbounded cases pass in the current Aiken suite. No live-chain ordering test was run here. |
| R2-5 | Design limit / quorum authority | Open. Current code requires a finite confirmation upper bound but sets no maximum horizon (**CODE FACT**). The prior evaluator report said a ten-year horizon was accepted; that PoC was not rerun on this revision. Only a threshold-authorized confirmation can choose the bound. |
| R2-6 | Operational compatibility | Open by design. A new script/policy does not retire an older deployed policy (**CODE FACT**). Full-unit lookup and the cutover instructions reduce accidental cross-policy selection; no migration or on-chain retirement path was verified. |
| R2-7 | Registration hygiene / possible availability effect | Open. Registration constrains the payment credential but not the stake credential (**CODE FACT**); reward effects depend on stake registration/delegation. A permissionless financial-operation spend can make a transaction built from the prior UTxO stale (**PLAUSIBLE HYPOTHESIS**); competitive ordering was not tested on a chain. |

F1 is only partially addressed: quorum can withdraw one unconfirmed proposal,
but the repeat cycle in R2-2 remains. F3 (shared confirmation/dispute
authority) is since resolved -- see the table above and `spec/rift.md`, F3.
F4 (opaque evidence) and F5 (terminal `Impaired`) remain design
limitations, not demonstrated unauthorized bypasses.

The earlier round-two report stated that nine evaluator PoCs matched their
predictions on a temporary copy based on `3b625df`. The source was
`/tmp/junie-session-261211-035313-cdz5/rift_poc.ak` with SHA-256
`051b44ee9cee0237022bcaa0c8dfeff1b612be82f47c6e7d03f2bdd8827bff61`. It is
not versioned in this repository and was not rerun during this review. Those
results are inherited historical evidence, not nine confirmations against the
current commit or against Cardano.

### Review of the consumer and recent changes

**Credit-gate checks -- CODE FACT, with current evaluator coverage.**
`rift_credit_gate.spend` requires the configured policy ID and token name, the
RIFT script payment credential, the configured logical `asset_id`, an inline
datum with `Active` state, the beneficiary signature, exactly one script input,
and an output paying the consumer input's complete value to the beneficiary.
The current Aiken tests include one accepted Active release and rejection cases
for UnderReview, Impaired, wrong NFT, missing reference, wrong address, missing
signature, and multiple consumer inputs. Static review and these tests found no
clear release bypass in that scope; they do not prove the absence of all bypasses
or exercise a live chain.

**Escrow liveness -- design limitation.** The consumer has only `Release`, and
release requires RIFT to be Active. If the RIFT asset becomes Impaired or stays
UnderReview, the consumer deposit can remain locked indefinitely. This follows
from the validator branches and is also stated in `spec/credit-gate.md`; it is
not an unauthorized withdrawal finding.

**Reference-input ordering -- CODE FACT plus untested network behavior.** The
consumer reads, but does not spend, the RIFT reference UTxO. A release accepted
while that UTxO is Active is not retroactively revoked by a later RIFT state
transition. A transition that consumes the referenced UTxO can make a competing
release stale, depending on inclusion order. This is expected reference-input
semantics, not a demonstrated race exploit; no competing transaction was run
against Yaci or Preprod in this review.

**Frontend network indication -- CODE FACT / configuration hygiene.** The
connection handler verifies provider `network_magic == 1` and checks wallet
`getNetworkId() == 0`. The first identifies the provider as Preprod; the second
checks a testnet wallet but does not establish a wallet-side Preprod network
magic. Do not interpret the provider label as proof that the wallet is on the
same testnet. This is a UI/configuration limitation, not an on-chain bypass.

### Discarded or bounded vectors

| Vector | Result and evidence bound |
|---|---|
| Add an unrelated asset to the RIFT continuation | The prior evaluator report said the validator rejected it. Current complete-`Value` equality is visible in source; the historical PoC is not part of this repository. |
| Change continuation datum, address, or reference script | Current source requires the expected datum, same address, and no reference script (**CODE FACT**); no separate current-version PoC was run. |
| Mint a second identity NFT or burn the existing one | Mint branch requires the configured seed input and quantity one; spend branches require an NFT-bearing continuation (**CODE FACT**). |
| Inflate quorum with duplicate or non-member signers | `members_signed` counts unique registered members from `extra_signatories` (**CODE FACT**, including the reviewed ContractsLibrary helper); no new adversarial test was run here. |
| Release against a wrong RIFT state or identity in the consumer | Current Aiken negative tests reject the covered UnderReview, Impaired, wrong-policy NFT, missing-reference, and wrong-address cases; they do not cover every malformed transaction combination. |

## Round 3 — external adversarial reading (2026-12-13)

Kimi (Moonshot AI) read `README.md`, `spec/rift.md`, `on-chain/validators/rift.ak`
including its tests, this document, `docs/BUSINESS_MODEL.md`, `docs/TOOLS.md`,
`docs/JUDGE.md` and `spec/credit-gate.md`, and stated its own scope limit: it did
not reach `rift_credit_gate.ak`, the off-chain TypeScript, `verify-preprod.mjs`
or the FAQ. Nothing below is claimed for the parts it did not read.

### F3 reopened as a conditional mitigation

**The finding.** Six documents in this repository described `challengers` and
`members` as "disjoint", and `docs/TECHNICAL.md` went further and called the
disjointness a property the design holds "by construction". The validator does
not check it. Both lists are parameters chosen by whoever compiles the script,
so an instance can be deployed with the same keys in both, and then the quorum
that confirmed a claim can reverse it on its own -- the exact authority
collapse F3 was raised about.

**Verified, not assumed.** `grep` for any intersection or disjointness logic in
`rift.ak` and `lib/helpers.ak` returns nothing, and the existing regression
`dispute_confirmed_fails_for_members_quorum` passes only because the *fixture*
`test_challengers` happens to be disjoint from `test_members`. It proves the
branch reads a different list; it proves nothing about the lists differing. A
new test, `dispute_confirmed_succeeds_when_challengers_overlap_members`,
deploys the overlapping configuration and shows the members quorum reversing
its own confirmed claim. It passes, which is the point: it asserts what the
validator actually does, so it turns red the day disjointness is enforced.

**Disposition.** F3 is reclassified from *resolved* to *mitigated by
configuration, not enforced by the protocol*, in `spec/rift.md` §8 and in every
document that repeated the claim. Enforcing disjointness in the validator is
the correct fix and changes the script hash, which retires the deployed preprod
instances this submission's evidence rests on; it is therefore recorded as an
open decision rather than applied here (see §8.5 for what silently shipping a
changed validator against a live instance already cost once).

**Also raised, already tracked.** A confirmer can push the deadline out by
choosing a distant validity upper bound. That is R2-5, already open: the
validator requires a finite upper bound but imposes no maximum horizon. The
off-chain builder adds a small buffer; a hostile builder is not obliged to.

**Raised and not accepted as new.** Several points restate limitations already
published rather than uncovering new ones: `RequestFinancialOperation` not
moving value (stated in `spec/rift.md` §8 and the README -- the consumer that
does move value is `rift_credit_gate`), the opaque evidence reference (F4),
terminal `IMPAIRED` (F5), the locked second deposit (documented, and on
preprod, where no value is at stake), and the absence of a validated buyer
(the business model's own opening status note). The reading was still useful
on all of them: several are described here more defensively than the evidence
warrants, and that is a writing defect even when the finding is not new.

**Not claimed.** No bonding, slashing, challenger reward or reputation
mechanism exists. The review is right that the protocol supplies no economic
reason to challenge, and this repository has never claimed one; it is listed
as a mainnet blocker in §8, not as a solved problem.

### Verification record and limits

Current-session commands and observed output:

- `just test-on-chain`: Aiken `v1.1.24+bacbeb3`; 28 checks, 0 errors, 0 warnings.
  That figure is this round's observation, not a standing claim: the suite had
  16 checks at `0ab88e5` (`spec/rift.md` §8.2), 28 here, and 31 after round 3
  below. Every count in this repository should be read with the revision it
  was taken at.
- `just -f off-chain/Justfile test`: 5 unit tests passed; the single integration test was skipped.
- `just test-integration`, frontend build, live-wallet checks, and Preprod checks were not run in this review.
- `spec/rift.md` §8.2 records an earlier isolated Yaci run and frontend build; that is inherited repository evidence and was not independently reproduced here.

The current report therefore makes no claim of Preprod security or current-session
Yaci success. The earlier PoC artifact is temporary and not reproducible from
the repository alone. The environment exposed no Cardano-specific `SKILL.md`
and no independent code-auditor agent; no such review is claimed. Skills used
for this report: `red-team-auditing`, `abductive-engineering`,
`daubert-defensible-writing`, `claim-provenance-discipline`,
`audit-before-patch`, `software-archaeology`, `git-discipline`,
`surgical-patcher`, and `irreversible-action-gate`.

Reopen R2-2 and R2-5 with evaluator regressions against the current commit;
reopen R2-7 with an explicit competing-transaction test and stake-credential
reward analysis. Reopen the consumer review if a reproducible transaction
releases value with a wrong NFT, wrong datum/state, missing beneficiary
signature, or reduced payout. Preprod integration remains unverified.

