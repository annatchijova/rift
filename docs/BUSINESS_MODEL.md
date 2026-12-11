# RIFT: business model

*[Español](MODELO_DE_NEGOCIO.md)*

> **Status of this document.** This is a proposed business model written for
> the hackathon, not a validated one. No customer interviews, pricing tests or
> market sizing have been done, and no figures are given on purpose: any
> number here would be invented. What *is* grounded is the technical
> capability it builds on, described in [`TECHNICAL.md`](TECHNICAL.md).

## 1. The problem

Real-world assets are being tokenized so they can be traded, financed or
used as collateral. The token is on-chain; the asset is not. When the asset
changes physically (a fire, a flood, a structural failure), the token does
not know. A protocol keeps lending against a house that has burned down,
unless someone with admin keys steps in by hand.

The two usual answers both have a weakness:

| Approach | Weakness |
|---|---|
| A central operator flips a flag | One party decides, without a public process, and can do it silently |
| An oracle or AI "decides" what happened | The chain treats an automated judgment of the physical world as fact |

## 2. What RIFT offers

RIFT is a **state layer** for tokenized real-world assets. It does not decide
what happened in the world. It turns an **authorized, auditable
determination** into an **on-chain state** that other contracts must respect.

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

| Segment | Their problem | What RIFT gives them |
|---|---|---|
| **Tokenization platforms** (real estate first) | Their tokens lose credibility if they can't reflect what happens to the asset | A standard, auditable state for every asset they issue |
| **Lenders and DeFi protocols** accepting RWA collateral | They can't see physical damage and must trust an operator | A state their contract can check: no `ACTIVE`, no operation |
| **Attesters** (inspectors, surveyors, adjusters) | Their reports live in PDFs nobody can act on automatically | Paid work whose signature has a direct, recorded on-chain effect |
| **Investors / token holders** | They can't verify how a decision about the asset was made | A public trail: who claimed, against which evidence, who confirmed, when |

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
| F1 mitigated for one proposal; a member can immediately re-propose (R2-2). Open F2–F5 and R2-2, R2-5–R2-7 ([`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)) | Time-bounded disputes (F2), an independent challenger (F3), controls for repeat proposals, deadline horizon, legacy policies and stake/reward routing |
| — | Legal framework: attester liability, recognition of the on-chain state by courts and registries |

## 8. Risks

- **The oracle problem is moved, not solved.** RIFT makes the determination
  process accountable; it does not make attesters honest. Collusion within a
  quorum is a real risk, mitigated only by who is chosen and by legal
  liability, not by code.
- **Legal recognition.** An on-chain `IMPAIRED` state has effect only on
  contracts that choose to read it. Its weight outside the chain depends on
  contracts and jurisdictions.
- **Adoption.** The value grows with the number of financial protocols that
  read RIFT state; a single integration is the first milestone.
- **Attester supply.** The model needs professionals willing to sign on-chain
  and paid enough to do it.

## 9. Next steps to validate

1. Build multi-party signing, so a real quorum can be demonstrated.
2. Integrate with one lending or collateral contract on preprod.
3. Talk to tokenization platforms and inspectors to test whether the fee
   hypotheses in §5 hold, before setting any price.
