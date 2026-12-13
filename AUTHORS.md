# Authorship, AI Assistance & Development Methodology

**Author:** [Anna Tchijova](https://github.com/annatchijova)

**Project:** RIFT — Real-world Integrity & Financial Transitions

**Event:** Cardano DevX Hackathon 2026

## Authorship and transparency

RIFT was developed by a single human participant with the assistance of multiple AI systems throughout the research, design, implementation, testing, documentation and presentation process.

I am voluntarily documenting how these tools were used because transparency about AI-assisted development is valuable to developers, researchers and judges.

This was my first experience developing on Cardano, working with Aiken and exploring real-world asset tokenization.

I was responsible for directing the project, defining its scope, introducing real-world scenarios, establishing the development methodology, supervising implementation, evaluating technical decisions and deciding which proposals to incorporate or reject.

## AI tools and their contributions

| Tool | Contribution |
|---|---|
| **ChatGPT** | Technical education, conceptual exploration, collaborative development of the original idea, architectural discussions and critical evaluation of proposed improvements. |
| **ChatGPT Work** | Visual identity, logo design, presentation slides and 64 adversarial questions challenging the project's technical, operational and commercial assumptions. |
| **Gemini** | Additional project evaluation, useful suggestions and alternative perspectives. |
| **Junie** | New ideas, project evaluation and guidance for directing the frontend toward a sober, institutional and evidence-first presentation. |
| **Claude** | Business model research, real-world precedents, source-backed market analysis, evaluation of commercial assumptions and Spanish frontend localization. |
| **Claude Code** | Substantial code implementation, frontend development, iterative improvements, testing and documentation under my supervision. |
| **Codex** | Substantial code implementation, technical review, testing, documentation and Spanish translation of repository documents under my supervision. |
| **Claude Code and Codex** | Assistance with end-to-end testing, debugging, validation of implementation changes and verification of expected behavior. |
| **Kimi** | Final adversarial review. Read the specification, the validator and the red-team record against the repository's own claims, declared its own reading limits, and found that the independence of the challenger quorum was asserted in the documentation but never enforced by the validator — which reopened finding F3. |

## Human contributions and design decisions

I introduced several extreme real-world scenarios that shaped RIFT's design, including fire, military occupation, armed conflict and physical destruction of tokenized assets.

I explicitly requested an independent verifier so third parties could inspect the recorded state without relying on RIFT's off-chain SDK or connecting a wallet.

I also questioned the project's assumptions, identified limitations, requested additional evidence and challenged conclusions that were insufficiently supported.

## A methodology built around 95 custom skills

Throughout development, I used a collection of **95 custom agent skills that I personally designed**, informed by the scientific method, vulnerability research, red teaming and forensic reasoning.

**[SKILLS — Engineering Discipline Skill Set](https://github.com/annatchijova/SKILLS)**

These skills provided a methodological framework for AI-assisted engineering, including:

- Hypothesis formulation and falsification.
- Evidence-based reasoning.
- Adversarial evaluation.
- Reproducible testing.
- Regression testing and red-green test discipline.
- Documentation of rejected hypotheses.
- Explicit separation of observations, assumptions and conclusions.
- Documentation of known limitations and unresolved issues.

The objective was to make the development process itself reviewable and reproducible.

## Collaborative deliberation

At several stages, I used a multi-model deliberation process, informally referred to as an **assembly**, in which different AI systems contributed proposals, objections and alternative approaches. I evaluated those contributions and made the final decisions.

One outcome was the addition of **Attester Availability**, a deterministic off-chain prototype addressing professional availability, regional capacity, backup assignments and response deadlines.

This feature was conceptually inspired by [MUSTER](https://github.com/annatchijova/muster), a previous project of mine exploring markets for future professional availability. No source code from MUSTER was reused; the RIFT-specific implementation was developed during this hackathon.

The RIFT-specific implementation, its design decisions and its development history should be evaluated through this repository's source code and commit history.

The separately attributed contributions are documented in [`docs/RED_TEAM_CODEX.md`](docs/RED_TEAM_CODEX.md), [`docs/RED_TEAM_CLAUDE_CODE.md`](docs/RED_TEAM_CLAUDE_CODE.md), [`docs/RED_TEAM_JUNIE.md`](docs/RED_TEAM_JUNIE.md) and [`docs/RED_TEAM_KIMI.md`](docs/RED_TEAM_KIMI.md). The consolidated findings and dispositions remain in [`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md).

## Frontend development and testing

The frontend underwent multiple iterations, from an initial functional interface to a refined bilingual institutional website.

Claude Code implemented substantial portions of the frontend, while ChatGPT contributed critical feedback, adversarial questions and suggestions for improving clarity, usability and the presentation of technical evidence.

Testing was performed using both the original and redesigned interfaces. Screenshots document different stages of development and execution.

## Accountability

AI systems contributed substantially to this project, including writing significant portions of the source code.

Generated code, recommendations and analytical conclusions remained subject to human evaluation, testing and revision.

I take responsibility for the final submission, the decisions made during development, the claims presented and the limitations documented.

AI assistance does not constitute an independent security audit or a guarantee of correctness.
