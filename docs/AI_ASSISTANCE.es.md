# Asistencia de IA

*[English](AI_ASSISTANCE.md)*

RIFT fue construido por Anna Tchijova (participación individual) con
asistencia de varias herramientas basadas en LLM durante el Cardano DevX
Hackathon 2026. Este documento nombra qué herramientas se usaron; el detalle
de qué hizo exactamente cada una todavía está pendiente de completar.

| Herramienta | Rol |
|---|---|
| Claude (Anthropic) | *(a describir)* |
| Codex (OpenAI) | *(a describir)* |
| Junie (JetBrains) | *(a describir)* |
| ChatGPT (OpenAI) | *(a describir)* |
| Gemini (Google) | *(a describir)* |
| Kimi (Moonshot AI) | Revisión adversarial, ronda 3. Leyó la especificación, el validador y el registro de red team de punta a punta y contrastó las afirmaciones contra ellos; su contribución está registrada en [`RED_TEAM_KIMI.md`](RED_TEAM_KIMI.md), y su hallazgo sobre F3 en la ronda 3 de [`RED_TEAM_ROUNDS.md`](RED_TEAM_ROUNDS.md), que cambió la disposición de ese hallazgo en este repositorio. |

La revisión adversarial figura acá junto con el resto a propósito: un modelo
que solo genera código y prosa para un proyecto no es un control sobre él. La
lectura de la ronda 3 de Kimi es la única entrada de esta tabla que volvió
*más débil* una afirmación de la documentación, que es el único tipo de aporte
por el que una revisión se puede acreditar con honestidad.

Ninguna herramienta tuvo autoridad para decidir, firmar o enviar nada
on-chain por su cuenta — ver [`TOOLS.md`](TOOLS.md) para la matriz de
autoridad que sigue cada integración de MCP/agente en este repositorio.
