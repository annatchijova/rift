# Codex red-team contribution

This document records Codex's adversarial engineering contribution to RIFT. It is an attribution and evidence map, not an independent security audit.

## Scope

Codex reviewed the protocol as an implementation and evidence system, with particular attention to:

- state-machine transitions and authorization boundaries;
- escrow consumption of the asset state through a reference input;
- preservation of the complete UTxO `Value`, including lovelace;
- empty-evidence rejection and evidence commitments;
- quorum, challenger separation and deadline behavior;
- attester availability, SLA boundaries, relief assignment and finding-independent pay;
- reproducibility, documentation claims and the distinction between unit, integration and preprod evidence.

## Recorded outputs

The repository's consolidated findings and dispositions are recorded in [`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md). The related implementation and evidence include:

- the on-chain regressions for value preservation and empty evidence;
- the deterministic attester-availability prototype and its replay fixture;
- the preprod evidence runbook and deployment manifest;
- the independent verifier and the documented limits of what it verifies;
- the adversarial judge FAQ in [English](FAQ_ADVERSARIALES.md) and [Spanish](FAQ_ADVERSARIALES_ES.md).

## Limits of this contribution

Codex did not perform an external security audit, formal verification, legal review or physical verification of any asset. Some findings remain open by design, including terminal `IMPAIRED` state behavior, repeated proposals, the lack of a production attester network and the absence of a real lending integration.

The final claims remain subject to the source code, tests, recorded transactions and limitations published in this repository.
