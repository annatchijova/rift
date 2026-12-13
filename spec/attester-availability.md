# Attester availability for RIFT

**Proposed service design · 2026-12-12.** The first deterministic off-chain planner now exists in `off-chain/src/attester-availability.ts`, with unit tests for capacity, relief, SLA boundaries, duplicate incidents, performance and integer-cent payments. Field trials and pricing validation are pending. This is an original design for RIFT. No on-chain scheduler or payroll contract has been added.

Run `npm run demo:availability --prefix off-chain` for a deterministic JSON
replay of two staffed incidents, relief reassignment and a third incident left
in overflow. The command is a local evidence fixture, not a live dispatch
service.

## What a platform would buy

A platform managing 500 tokenized properties could ask, “If two buildings in the same region need inspections this morning, who has agreed to take each call, by when, and what happens if nobody answers?” Its risk or operations lead would buy staffed shifts with explicit limits and a record of performance. The public asset state would remain readable on the same terms as today.

The agreement would name the covered asset identifiers, region, professional qualification, shift in UTC, maximum concurrent inspections, acknowledgment deadline, visit target, amount of standby pay, intervention tariff and remedy for missed service. An asset count specifies the portfolio in scope. Staffing determines the number of simultaneous incidents the platform can actually book.

## A worked shift

Assume one region, two primary inspectors with one slot each, and one paid relief inspector reserved for that shift. For illustration, the customer and operator agree on a 15-minute acknowledgment deadline and an escalation to relief at minute five. These are pilot inputs.

| Time (UTC) | Dispatch record | Customer consequence |
|---|---|---|
| 09:00 | The desk records two covered incidents and assigns one to each primary. | Both customer deadlines are 09:15. |
| 09:03 | The first inspector signs an acknowledgment. | The first case has a named responder. Site arrival and report delivery still need their own receipts. |
| 09:05 | The second primary has not answered. The desk closes that offer and assigns relief to the same incident. | The customer keeps the original 09:15 deadline. A late acknowledgment from the primary cannot take the assignment back. |
| 09:11 | Relief acknowledges. | The second case meets the customer response target. The primary’s missed offer remains visible separately. |
| 09:12 | A third property reports damage. Both contracted slots are occupied. | Record overflow, alert the buyer and offer separately authorized capacity. The relief shift cannot also be sold as a third guaranteed slot. |

If nobody acknowledges by 09:15, record a missed customer SLA and escalate to the buyer. Later assistance can still be recorded. A missed deadline, paid service credit or replacement changes only the service record. None changes the condition of the property.

## Dispatch and evidence

1. **Enroll a shift.** The operator checks credentials, expiry, region, conflicts and overlapping commitments across plans. Primary and relief professionals accept the terms before the shift starts. Count each person's available working time once, including travel. Keep names, contact details and addresses in access-controlled records.
2. **Accept an incident.** The desk timestamps receipt against a stable case ID and the asset's network, policy ID and token name. Record out-of-window, out-of-region and overflow requests explicitly. Reserve one eligible slot atomically with the assignment. A repeated notice with the same incident ID returns the existing case.
3. **Record the response.** Each offer has a unique ID, recipient and cutoff. The professional signs an acknowledgment naming the case and offer. Use the desk's recorded receipt time in UTC. At the cutoff, the offer has expired. Only the current offer can win. Preserve the original customer deadline across retries, refusal and replacement.
4. **Record the work.** Record arrival or documented access failure, delivery time, and the digest of the signed report. Close the assignment and release its slot once. A report may find impairment, find no damage, or be inconclusive. All three can satisfy the contracted inspection work.
5. **Hand off to RIFT.** An authorized professional reviews the evidence and decides whether to propose impairment. Dispatching someone grants no signing authority. A substitute already in the asset's configured members can propose. Any other qualified substitute can provide evidence for a member to assess. A completed inspection can end without a chain transaction. If a transaction occurs, link its confirmed hash to the case.

The acknowledgment would sign a versioned payload containing the terms digest, region, shift, asset reference, case ID, offer ID, professional key and cutoff. Changing a field invalidates that signature. The dispatch audit record would retain the payload, signature, event ID and UTC receipt time. Corrections append a new event referencing the original. The pilot trusts the desk's clock and receipt log. Establishing site attendance and the accuracy of the report requires separate evidence.

## Money and professional independence

| Charge | Proposed trigger | Recipient or purpose |
|---|---|---|
| Registration | Platform enrolls an asset | One-time onboarding work |
| Standby subscription | Agreed regional shift is staffed, including quiet shifts | Named primary and relief professionals earn agreed standby pay for holding capacity |
| Intervention | Inspector performs and documents the agreed work | Inspector receives the tariff agreed before dispatch |
| Procedure administration | Operator completes the agreed case file, including closures without an impairment claim | Fixed administration fee |
| Enterprise integration | Platform accepts an integration or support milestone | B2B integration and maintenance |

Until measured, prices and margins are open. To test one shift's economics, compare standby revenue against primary pay, relief pay, dispatch costs and service credits. Track inspection income and costs separately. A viable subscription must fund the promised coverage even in a month with zero incidents.

**Pay follows work.** Keep the same tariff, performance criteria and future assignment eligibility for the same work whether a professional reports damage, reports no damage, abstains or disputes an earlier assessment. Exclude impairment rates, payout values and agreement with the buyer from ranking. Allow recusal for a conflict and use the relief procedure. Record recusal separately from failure to respond.

**Start with a service credit.** The proposed agreement states a capped credit payable by the operator to the buyer for a missed covered response. Record one credit per missed case, including cases that eventually receive service. A reviewer independent of the buyer, dispatcher and assigned inspector can examine dated receipts and rule on a contested credit. The pilot would model the amount with test units. Funding, liability, exclusions and appeal terms need agreement before selling coverage. A bond posted by an individual inspector is a later design decision.

An appeal over response time can change a service credit. A challenge to an asset determination uses the asset's deployed rules. In the current validator, withdrawing an unconfirmed proposal requires the members' quorum. Reversing a confirmed claim during its window requires the configured challenger quorum. Booking, paying or replacing a professional changes neither list. [Validator](../on-chain/validators/rift.ak) · [F3 version note](rift.md#8-known-limitations-and-open-findings)

## First prototype and acceptance criteria

Use one regional roster, one platform, a controllable clock and simulated receipts. Produce a case timeline, slot occupancy, any proposed credit and the reason it arose. This slice needs no token issuance, wallet, custody of funds or asset-validator changes. Reserve transfers are deferred because reassignment would require fresh checks of coverage, eligibility and conflicts.

| Fixture | Expected result |
|---|---|
| No calls all shift | Eligible primaries and relief earn standby pay. Intervention count and fees are zero. |
| The worked shift above | Two covered cases, one substitute, one overflow, zero late customer acknowledgments. |
| Two offers race for one person or a notice is retried | One slot is assigned once. A retry preserves the case, deadline and fees. |
| Acknowledgment arrives at cutoff or after reassignment | Preserve the receipt as late. Keep the current assignee and original deadline. |
| A valid receipt is presented for a different asset or shift | Reject it and preserve the original assignment. |
| Both primary and relief miss the covered deadline | Record one missed SLA and one provisional credit. A later acknowledgment preserves that history. |
| Replacement lacks valid credentials or has a conflict | Skip that candidate, log why, and escalate if the eligible roster is exhausted. |
| Identical work produces different findings | Fees and service metrics match. Only a separate authorized RIFT action can open an asset review. |
| A regional event takes primary and relief offline together | Show actual uncovered demand and missed covered deadlines. Keep overflow visible in the pilot results. |

For the buyer, report covered calls acknowledged on time **out of all covered calls**, plus overflow and out-of-scope counts. For staffing, report concurrent demand, substitutions, missed offers and documented arrival times by region. For cases with a RIFT action, measure signed determination to first verifiable consumer decision separately. Keep cases with no observed decision visible. A useful pilot compares these measures and total spend with the platform's current dispatch process.

## Decision to revisit after the pilot

Use a regional rota with fixed slots and paid relief. A call-out-only directory costs less in quiet periods but gives a buyer no advance commitment. A separate capacity contract could automate settlement but would still need trusted dispatch receipts and a process for contested misses. The off-chain prototype is reversible while the parties learn which timestamps they trust and what standby actually costs. Revisit staffing when a common incident exhausts primary and relief capacity. Revisit settlement when a platform and independent professionals agree on a payable obligation and can reproduce the same service-credit decision from the receipts.
