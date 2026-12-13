# AI assistance

*[Español](AI_ASSISTANCE.es.md)*

RIFT was built by Anna Tchijova (solo entry) with assistance from several
LLM-based tools during the Cardano DevX Hackathon 2026. This document names
which tools were used; a fuller account of what each one specifically did is
still to be filled in.

| Tool | Role |
|---|---|
| Claude (Anthropic) | *(to describe)* |
| Codex (OpenAI) | *(to describe)* |
| Junie (JetBrains) | *(to describe)* |
| ChatGPT (OpenAI) | *(to describe)* |
| Gemini (Google) | *(to describe)* |
| Kimi (Moonshot AI) | Adversarial review, round 3. Read the specification, the validator and the red-team record end to end and challenged the claims against them; its contribution is recorded in [`RED_TEAM_KIMI.md`](RED_TEAM_KIMI.md), and its finding on F3 in [`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md) round 3, which changed this repository's disposition of that finding. |

Adversarial review is listed here with the rest on purpose: a model that
only generates code and prose for a project is not a check on it. Kimi's
round-3 reading is the one entry in this table that made a claim in the
documentation weaker, which is the only kind of contribution a review can
honestly be credited for.

No tool had authority to decide, sign, or submit anything on-chain on its
own — see [`TOOLS.md`](TOOLS.md) for the authority matrix every MCP/agent
integration in this repository follows.
