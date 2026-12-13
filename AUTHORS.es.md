# Autoría, asistencia de IA y metodología de desarrollo

**Autora:** [Anna Tchijova](https://github.com/annatchijova)

**Proyecto:** RIFT — Real-world Integrity & Financial Transitions

**Evento:** Cardano DevX Hackathon 2026

## Autoría y transparencia

RIFT fue desarrollado por una única participante humana con la asistencia de múltiples sistemas de inteligencia artificial durante las etapas de investigación, diseño, implementación, pruebas, documentación y presentación.

Documento voluntariamente cómo utilicé estas herramientas porque considero que la transparencia sobre el desarrollo asistido por inteligencia artificial aporta valor a desarrolladores, investigadores y miembros del jurado.

Esta fue mi primera experiencia desarrollando en Cardano, trabajando con Aiken y explorando la tokenización de activos del mundo real.

Fui responsable de dirigir el proyecto, definir su alcance, introducir escenarios del mundo real, establecer la metodología de desarrollo, supervisar la implementación, evaluar las decisiones técnicas y decidir qué propuestas incorporar o descartar.

## Herramientas de inteligencia artificial y sus contribuciones

| Herramienta | Contribución |
|---|---|
| **ChatGPT** | Formación técnica, exploración conceptual, desarrollo colaborativo de la idea original, discusiones arquitectónicas y evaluación crítica de posibles mejoras. |
| **ChatGPT Work** | Identidad visual, diseño del logo, diapositivas de presentación y elaboración de 64 preguntas adversariales que cuestionan los supuestos técnicos, operativos y comerciales del proyecto. |
| **Gemini** | Evaluación adicional del proyecto, sugerencias útiles y perspectivas alternativas. |
| **Junie** | Ideas nuevas, evaluación del proyecto y orientación para dirigir el frontend hacia una presentación sobria, institucional y centrada en la evidencia. |
| **Claude** | Investigación del modelo de negocio, antecedentes del mundo real, análisis de mercado respaldado por fuentes, evaluación de hipótesis comerciales y localización del frontend al español. |
| **Claude Code** | Implementación de una parte sustancial del código, desarrollo del frontend, mejoras iterativas, pruebas y documentación bajo mi supervisión. |
| **Codex** | Implementación de una parte sustancial del código, revisión técnica, pruebas, documentación y traducción al español de documentos del repositorio bajo mi supervisión. |
| **Claude Code y Codex** | Asistencia en pruebas de extremo a extremo, depuración, validación de cambios y comprobación del comportamiento esperado. |
| **Kimi** | Revisión adversarial final. Leyó la especificación, el validador y el registro de red team contra las propias afirmaciones del repositorio, declaró sus límites de lectura, y detectó que la independencia del quórum de impugnadores estaba afirmada en la documentación pero no exigida por el validador — lo que reabrió el hallazgo F3. |

## Contribuciones humanas y decisiones de diseño

Introduje varios escenarios extremos del mundo real que dieron forma al diseño de RIFT, incluyendo incendios, ocupación militar, conflictos armados y destrucción física de activos tokenizados.

También solicité expresamente el desarrollo de un verificador independiente que permitiera a terceros inspeccionar el estado registrado sin depender del SDK off-chain de RIFT ni conectar una billetera.

Una parte importante de mi trabajo consistió en cuestionar los propios supuestos del proyecto, identificar limitaciones, solicitar evidencia adicional y discutir conclusiones insuficientemente fundamentadas.

## Una metodología basada en 95 skills propias

Durante todo el desarrollo utilicé una colección de **95 skills para agentes que diseñé personalmente**, basadas en el método científico, la investigación de vulnerabilidades, el red teaming y el razonamiento forense.

**[SKILLS — Engineering Discipline Skill Set](https://github.com/annatchijova/SKILLS)**

Estas skills proporcionaron un marco metodológico para el desarrollo asistido por inteligencia artificial que incluye:

- Formulación y refutación de hipótesis.
- Razonamiento basado en evidencia.
- Evaluación adversarial.
- Pruebas reproducibles.
- Pruebas de regresión y metodología de pruebas rojo-verde.
- Documentación de hipótesis refutadas.
- Separación explícita entre observaciones, supuestos y conclusiones.
- Documentación de limitaciones conocidas y cuestiones pendientes.

El objetivo fue que el propio proceso de desarrollo pudiera revisarse y reproducirse.

## Deliberación colaborativa

En distintas etapas utilicé un proceso de deliberación entre múltiples modelos, al que informalmente denomino **asamblea**, en el que diferentes sistemas de inteligencia artificial aportaron propuestas, objeciones y alternativas. Evalué esas contribuciones y tomé las decisiones finales.

Uno de los resultados fue la incorporación de **Attester Availability**, un prototipo determinista off-chain que aborda la disponibilidad profesional, la capacidad regional, las suplencias y los plazos de respuesta.

Esta funcionalidad tuvo como antecedente conceptual [MUSTER](https://github.com/annatchijova/muster), un proyecto anterior de mi autoría que explora mercados de disponibilidad profesional futura. No se reutilizó código fuente de MUSTER; la implementación específica de RIFT se desarrolló durante esta hackathon.

La implementación específica de RIFT, sus decisiones de diseño y su historial de desarrollo pueden evaluarse mediante el código fuente y el historial de commits del propio repositorio.

Las contribuciones atribuidas por separado están documentadas en [`docs/RED_TEAM_CODEX.md`](docs/RED_TEAM_CODEX.md), [`docs/RED_TEAM_CLAUDE_CODE.md`](docs/RED_TEAM_CLAUDE_CODE.md), [`docs/RED_TEAM_JUNIE.md`](docs/RED_TEAM_JUNIE.md) y [`docs/RED_TEAM_KIMI.md`](docs/RED_TEAM_KIMI.md) (en inglés). Los hallazgos y disposiciones consolidados siguen publicados en [`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md).

## Desarrollo y pruebas del frontend

El frontend atravesó múltiples iteraciones, desde una interfaz funcional inicial hasta un sitio institucional bilingüe más elaborado.

Claude Code implementó una parte sustancial del frontend, mientras que ChatGPT aportó observaciones críticas, preguntas adversariales y sugerencias para mejorar la claridad, la usabilidad y la presentación de evidencia técnica.

Se realizaron pruebas tanto con la interfaz original como con la rediseñada. Las capturas de pantalla documentan distintas etapas del desarrollo y la ejecución.

## Responsabilidad

Los sistemas de inteligencia artificial contribuyeron sustancialmente al proyecto, incluyendo la escritura de una parte significativa del código fuente.

El código generado, las recomendaciones y las conclusiones analíticas estuvieron sujetos a evaluación humana, pruebas y revisiones.

Asumo la responsabilidad de la entrega final, las decisiones tomadas durante el desarrollo, las afirmaciones presentadas y las limitaciones documentadas.

La asistencia de inteligencia artificial no constituye una auditoría independiente de seguridad ni una garantía de corrección.
