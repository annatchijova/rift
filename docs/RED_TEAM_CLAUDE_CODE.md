# Claude Code red-team contribution

This document records Claude Code's adversarial engineering and presentation contribution to RIFT. It is an attribution and evidence map, not an independent security audit.

## Scope

Claude Code reviewed and challenged RIFT across the implementation, repository presentation and judge-facing evidence, with particular attention to:

- business-model assumptions, buyer definition and monetization claims;
- the distinction between a public protocol state and an operated service around that state;
- attester availability, response SLAs, capacity, relief assignment and compensation independent of findings;
- escrow behavior when an asset becomes `UNDER_REVIEW` or `IMPAIRED`;
- the actual scope of the quorum and the limits of the single-wallet web demonstration;
- reproducibility of CI, devnet and preprod evidence;
- independent-verifier claims and the distinction between recorded state and physical truth;
- bilingual frontend usability, the adversarial FAQ and the generated Markdown exports.

## Recorded outputs

The consolidated protocol findings are recorded in [`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md). The related repository outputs include:

- the institutional bilingual frontend under `frontend/`;
- the 64-question adversarial FAQ generated from `frontend/content/`;
- the English and Spanish Markdown FAQ exports served from the repository and Vercel;
- the technical, commercial and evidence documentation linked from the landing page;
- explicit statements of what is implemented, demonstrated, proposed or still pending.

## Limits of this contribution

Claude Code did not perform an external security audit, formal verification, legal review or physical verification of any asset. Its review and implementation work remained subject to human direction, repository tests, source inspection and the limitations documented in the protocol specification.

The frontend and FAQ improve access to evidence; they do not expand what the protocol has actually demonstrated.
