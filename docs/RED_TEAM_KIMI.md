# Kimi contribution: final adversarial review

This document records Kimi's (Moonshot AI) contribution to RIFT. It is a
contribution record, not an independent security audit. The consolidated
findings and their dispositions are in
[`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md), round 3.

## Scope, as the review itself stated it

Kimi read `README.md`, `spec/rift.md`, `on-chain/validators/rift.ak`
including its tests, `RED_TEAM_ROUNDS.md`, `BUSINESS_MODEL.md`, `TOOLS.md`,
`JUDGE.md` and `spec/credit-gate.md`. It declared its own limit before
starting: it did not reach `rift_credit_gate.ak`, the off-chain TypeScript
(`contract.ts`, `attester-availability.ts`), `scripts/verify-preprod.mjs` or
the FAQ, and nothing is claimed here for the parts it did not read.

Stating that boundary unprompted is the reason this review was worth acting
on. A review that does not say where it stopped cannot be checked.

## The finding that changed the repository

Six documents described `challengers` and `members` as "disjoint", and
`docs/TECHNICAL.md` claimed the disjointness held "by construction" — that
the confirming quorum "cannot also satisfy the confirmed branch of
`Dispute`". The validator never compares the two lists. Both are parameters
chosen by whoever compiles the script, so an instance can hold the same keys
in both, and then the quorum that confirmed a claim can reverse it alone.

This was verified against the live code before anything was changed: no
intersection or disjointness logic exists in `rift.ak` or `lib/helpers.ak`,
and the existing regression `dispute_confirmed_fails_for_members_quorum`
passes only because the test fixture happens to use disjoint lists. The test
`dispute_confirmed_succeeds_when_challengers_overlap_members` was added to
demonstrate the overlapping configuration; it passes, and that is the point.

F3 was reclassified from *resolved* to *partially addressed; independence is
configured, not enforced*, in every document that had repeated the claim.
Enforcing disjointness on-chain changes the script hash and would retire the
deployed preprod instances, so that decision is recorded as open rather than
taken.

## Secondary observations acted on

- The three on-chain test counts recorded across documents (16, 28, 30) read
  as a contradiction because none of them carried the revision it was taken
  at. They are now stamped with their revision or date.
- Several already-published limitations were described more defensively than
  the evidence warranted. That is a writing defect even when the underlying
  finding is not new, and the wording was corrected.

## Observations not accepted as new

The review also restated limitations this repository already publishes:
`RequestFinancialOperation` not moving value (the consumer that does is
`rift_credit_gate`), the opaque evidence reference (F4), terminal `IMPAIRED`
(F5), the locked second deposit (documented, on preprod, where no value is
at stake), the deadline horizon (R2-5), and the absence of a validated buyer
(the business model's own opening status note). Its reading of the economics
is correct and was never contested: no bonding, slashing, challenger reward
or reputation mechanism exists, and none has been claimed.

## Standing

Kimi's review did not replace human decisions, repository verification, or
the limitations documented in the source code and specifications. Its value
here was specific and measurable: it made a documented claim weaker, which
is the only kind of result an adversarial review can honestly be credited
for.
