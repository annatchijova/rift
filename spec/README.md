# Protocol specification

This folder holds the **specification** of rift: what the protocol
does and why it is safe, written as plain text (Markdown) for people to read.
Nothing in it is executed or built.

Use it to design a change before writing validators, and to review changes
against: if the code and the spec disagree, one of them is wrong.

## Conventions

- One document per protocol or feature. Add new ones next to the existing
  ones and list them below.
- Each document describes **actors**, **assets**, **validators** (parameters,
  datum, redeemer, and the rules they enforce), **transactions** (inputs,
  outputs, mint), and the **invariants** the protocol must keep.
- Keep the spec in step with the code: a pull request that changes a validator
  updates its spec in the same change.
- Formal, machine-checked specifications belong to the formal-methods
  component, not here. This folder is the human-readable source of intent.

## Documents

- [`rift.md`](rift.md): the RIFT asset state machine
  (`on-chain/validators/rift.ak`): actors, the `ACTIVE -> UNDER_REVIEW ->
  IMPAIRED` transitions, the financial-operation gate, what the evidence hash
  does and does not mean, and the known limitations.
- [Credit gate](credit-gate.md) describes the reference-input escrow consumer.
- [Attester availability](attester-availability.md) proposes a regional inspection service and defines the cases for its first simulation.
