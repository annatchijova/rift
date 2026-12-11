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
| F3 | Confirmation and dispute use the same member list and threshold. This is an authority-model limitation, not an independently demonstrated bypass. |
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
current off-chain lookup behavior. Asset lookup now uses the complete native
asset unit, including policy ID and token name. A test covers two synthetic
policies with the same logical asset identifier, ensuring that a consumer does
not silently follow the wrong deployment.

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

The consumer unit tests reject `UnderReview`, `Impaired`, a wrong NFT, a
missing reference, a wrong script address, a missing beneficiary signature, and
multiple consumer inputs. The Yaci integration test accepted an Active release
of a 3 ADA escrow, rejected release during review, finalized the RIFT state,
and rejected release after impairment. The RIFT reference UTxO remained
available after the Active consumer transaction. This is a composability
demonstration, not a complete lending protocol. The implementation is in
[`cb48ae9`](https://github.com/annatchijova/rift/commit/cb48ae9).

## Verification record

The current verification evidence is:

- 28/28 Aiken unit checks passed, including 20 core asset checks and 8 consumer checks.
- 5/5 off-chain integration tests passed on the isolated Yaci run.
- The frontend build and provider, wallet-network, identity, countdown, and transaction-link smoke checks passed.
- Preprod registration and live-wallet confirmation remain pending.

The unresolved findings are F3, F4, F5, R2-2, R2-5, R2-6, and R2-7. They
should not be presented as fixed by the completed rounds. Any future mitigation
should add a regression and update both this record and `spec/rift.md`.

