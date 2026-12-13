# RIFT: resumen técnico

[README en inglés](../README.md) | [README en español](../README.es.md) | [Technical overview](TECHNICAL.md) | **Técnico**

Este documento está dirigido a quienes quieren entender cómo está construido RIFT y qué evidencia respalda cada afirmación. La especificación normativa está en [`spec/rift.md`](../spec/rift.md). Cuando este documento y el validador difieren, prevalece el validador (`on-chain/validators/rift.ak`), y la diferencia constituye un defecto.

Para un registro breve y navegable del alcance técnico, comercial y legal que
queda pendiente, ver [`KNOWN_LIMITATIONS.es.md`](../KNOWN_LIMITATIONS.es.md).
Los hallazgos normativos y su evidencia completa siguen en
[`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings).

## 1. Principio de diseño

RIFT separa cuatro capas y asigna una autoridad distinta a cada una:

```mermaid
flowchart LR
    subgraph OFF["Fuera de la cadena: fuera de Cardano"]
        EV["Evidencia<br/>informes, fotos, declaraciones<br/>(almacenada off-chain)"]
        AT["Attestadores humanos<br/>deciden qué ocurrió"]
        AI["Herramientas de IA / MCP<br/>extraen, redactan, verifican<br/>nunca firman, nunca envían"]
    end
    subgraph ON["On-chain: validador rift_asset"]
        DET["Reglas de determinación<br/>quién puede reclamar, quorum,<br/>ventana de impugnación"]
        ST["Estado del activo<br/>ACTIVE / UNDER_REVIEW / IMPAIRED"]
        CON["Consecuencia<br/>operación financiera permitida<br/>si y solo si el estado es ACTIVE"]
    end
    EV -- "evidencia completa" --> AT
    AI -. "propuesta acotada,<br/>no determinación" .-> AT
    AT -- "transacciones firmadas<br/>+ solo hash de evidencia" --> DET
    DET --> ST --> CON
```

- **Off-chain:** la determinación de los attestadores y la evidencia. La cadena recibe únicamente `evidence_hash`, un compromiso criptográfico con la evidencia; no recibe la evidencia ni un juicio sobre ella.
- **On-chain:** quién puede afirmar algo, cuántos deben confirmarlo, cuánto tiempo puede impugnarse y qué bloquea un estado final. Todo esto es determinístico.
- **Herramientas de IA:** no tienen autoridad para firmar. Sus acciones permitidas y prohibidas están fijadas en [`docs/TOOLS.md`](TOOLS.md).

## 2. Arquitectura del repositorio

El proyecto sigue el contrato de interfaces de `cardano-init`: los componentes no se importan directamente entre sí; se conectan mediante `blueprint/plutus.json` y el `.env` raíz.

| Directorio | Stack | Responsabilidad |
|---|---|---|
| `on-chain/` | Aiken v1.1.24, Plutus V3 | Multivalidador `rift_asset` (mint + spend); produce el blueprint |
| `off-chain/` | TypeScript, MeshJS | Constructores de transacciones de `RiftContract`, codec del datum y CLI |
| `frontend/` | Vite, TypeScript vanilla, CIP-30 | Sitio estático bilingüe: landing, demo, verificador independiente y FAQ; inglés en la raíz y español bajo `es/` |
| `devnet/` | Yaci DevKit | Cadena local descartable para pruebas de integración |
| `spec/` | Markdown | Especificación contra la que se revisa el código |
| `docs/` | Markdown | Documentación técnica y matriz de autoridad de IA |

`rift_asset` es un multivalidador: `mint` y `spend` compilan en el mismo script, por lo que el policy ID y la dirección del script comparten un hash (`off-chain/src/contract.ts`, comentario en `getRiftValidators`).

### 2.1 Contrato entre componentes

El build de Aiken escribe el blueprint CIP-57 en `blueprint/plutus.json`. Los consumidores deben leer ese archivo y degradar correctamente si todavía no existe. La configuración de red se comparte mediante `.env`; un `INDEXER_URL` presente habilita el devnet local y, si está vacío, el código usa proveedores públicos según la configuración disponible.

El árbol de componentes y los nombres de archivo se mantienen en el [documento técnico inglés](TECHNICAL.md), que funciona como referencia exhaustiva de la estructura del repositorio.

### 2.2 Sitio publicado

El sitio se construye como una aplicación Vite multipágina y se publica mediante `vercel.json`:

- **`index.html` / `es/index.html`:** landing estática con evidencia de ejecución y enlaces a transacciones. No necesita wallet, provider key ni JavaScript para mostrar la evidencia.
- **`app.html` / `es/app.html`:** demo del producto. Requiere una wallet Lace y una provider key para operar contra preprod.
- **`verify.html` / `es/verify.html`:** verificador independiente, también disponible mediante `scripts/verify-preprod.mjs`. No importa el SDK off-chain de RIFT ni MeshJS.
- **`faq.html` / `es/faq.html`:** preguntas y respuestas adversariales, búsqueda local, enlaces profundos y control de expandir todo. Funciona sin credenciales.
- **`questions.html`:** redirección histórica hacia `faq.html`.

Las páginas declaran su propio `lang`, enlazan su contraparte mediante `hreflang` y mantienen en inglés los nombres de estados, redeemers, campos del datum e identificadores on-chain para que puedan compararse literalmente con el explorador.

El verificador usa su propio lector CBOR y sus propias consultas a un endpoint compatible con Blockfrost. Su bundle es separado del bundle de la demo y no descarga el código de construcción de transacciones.

No se incluye una provider key de preprod en el build publicado ni en `vercel.json`. La clave local `VITE_BLOCKFROST_PROJECT_ID` puede ser embebida por Vite en un build local y, por eso, un `dist/` generado con esa variable no debe publicarse.

## 3. Máquina de estados

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: Register<br/>consume seed UTxO, mint NFT
    ACTIVE --> ACTIVE: RequestFinancialOperation<br/>sin firma, datum sin cambios
    ACTIVE --> PROPOSED: ProposeAttestation<br/>firma de 1 miembro, evidence_hash definido
    state UNDER_REVIEW {
        PROPOSED --> CONFIRMED: QuorumConfirm<br/>firman threshold miembros<br/>deadline = límite superior + ventana
    }
    PROPOSED --> ACTIVE: Dispute (retirar)<br/>firman threshold miembros
    CONFIRMED --> ACTIVE: Dispute<br/>firman challenge_threshold challengers
    CONFIRMED --> IMPAIRED: FinalizeTransition<br/>cualquiera, límite inferior >= deadline
    IMPAIRED --> [*]: terminal en esta versión
```

En cadena, `PROPOSED` y `CONFIRMED` tienen `state = UnderReview`; se diferencian por el campo `confirmed` del datum. La operación financiera se rechaza en ambos estados y también en `IMPAIRED`.

## 4. Contrato on-chain

Los parámetros quedan fijados al desplegar. Cambiar cualquiera produce otro hash de script.

| Parámetro | Tipo | Función |
|---|---|---|
| `seed_utxo` | `OutputReference` | Lo consume `Register`; hace que la policy sea de un solo uso |
| `asset_id` | `ByteArray` | Identificador off-chain, por ejemplo `RIFT-HOUSE-001` |
| `token_name` | `AssetName` | Nombre del NFT del activo |
| `members` | `List<VerificationKeyHash>` | Attestadores autorizados |
| `threshold` | `Int` | Firmas distintas para confirmar o retirar una propuesta no confirmada |
| `challengers` | `List<VerificationKeyHash>` | Impugnadores independientes, separados de `members` |
| `challenge_threshold` | `Int` | Firmas distintas para impugnar un reclamo confirmado |
| `challenge_window` | `Int` (ms) | Duración de la ventana de impugnación |

### 4.1 Datum `RiftDatum`

| Campo | Tipo | Valor en reposo |
|---|---|---|
| `asset_id` | `ByteArray` | fijo |
| `state` | `Active` / `UnderReview` / `Impaired` | `Active` o `Impaired` |
| `evidence_hash` | `ByteArray` | `#""` |
| `requested_state` | `AssetState` | `Active` |
| `confirmed` | `Bool` | `False` |
| `challenge_deadline` | `Int` (POSIX ms) | `0` |

Los últimos cuatro campos usan valores sentinel en lugar de `Option`. En Aiken v1.1.24, dentro de este validador y con la importación de ContractsLibrary, un cast `expect` de un campo `None` producía un error builtin `HeadList`, reproducido en el evaluator de MeshJS y en el Ogmios del devnet.

### 4.2 Redeemers y transiciones

| Redeemer | Precondición | Firmantes | Tiempo | Efecto |
|---|---|---|---|---|
| `ProposeAttestation{h, s}` | `Active`, `s = Impaired`, `h ≠ ""` | ≥ 1 miembro | — | `UnderReview`, guarda `h` y `s` |
| `QuorumConfirm` | `UnderReview`, no confirmado, `h ≠ ""` | ≥ `threshold` miembros | límite superior finito `t` | `confirmed`, `deadline = t + window` |
| `Dispute` | `UnderReview`, no confirmado | ≥ `threshold` miembros | — | vuelve a `Active` |
| `Dispute` | `UnderReview`, confirmado | ≥ `challenge_threshold` challengers | estrictamente antes del deadline | vuelve a `Active` |
| `FinalizeTransition` | `UnderReview`, confirmado | ninguno | límite inferior ≥ `deadline` | `state = requested_state`, reinicia campos |
| `RequestFinancialOperation` | `Active` | ninguno | — | datum sin cambios |

Cada rama de gasto exige que el NFT vuelva a salir a la misma dirección, con el mismo `Value` completo —incluido lovelace—, sin reference script y con el datum esperado (`continuation_matches`). El NFT no abandona el script y el valor del UTxO no puede drenarse.

La confirmación usa el límite superior de validez de la transacción, por lo que el deadline no puede quedar antes de la confirmación real. La finalización usa el límite inferior, por lo que un reclamo no puede finalizarse anticipadamente.

### 4.3 Quorum

El conteo de firmas reutiliza `members_signed` de ContractsLibrary (`contracts_library/smart_wallet/checks`, v0.2.0, Apache-2.0). La función deduplica `members`, cuenta cada miembro como máximo una vez, ignora firmantes que no son miembros y devuelve `False` si no se cumple `0 < threshold <= |unique members|`.

`Dispute` utiliza dos quorums diferentes según `old_datum.confirmed`: `(members, threshold, ...)` para retirar una propuesta no confirmada y `(challengers, challenge_threshold, ...)` para revertir un reclamo confirmado. Por construcción, los conjuntos de firmantes son independientes.

## 5. Flujo de transacciones

El end-to-end ejecuta la rama sin disputa; la rama de disputa está cubierta por los tests unitarios on-chain.

```mermaid
sequenceDiagram
    autonumber
    actor R as Registrante
    actor A as Attestador
    actor Q as Quorum
    actor X as Cualquiera
    participant V as validador rift_asset<br/>(evaluado por el ledger)
    R->>V: Register: consume seed UTxO, acuña NFT, datum ACTIVE
    V-->>R: aceptada
    X->>V: RequestFinancialOperation
    V-->>X: aceptada (estado ACTIVE)
    A->>V: ProposeAttestation(evidence_hash, Impaired), 1 firma
    V-->>A: aceptada, estado UNDER_REVIEW
    X->>V: RequestFinancialOperation
    V-->>X: rechazada (estado no ACTIVE)
    Q->>V: QuorumConfirm, threshold firmas, límite superior t
    V-->>Q: aceptada, deadline = t + challenge_window
    alt el quorum impugna el reclamo
        Q->>V: Dispute, threshold firmas
        V-->>Q: aceptada, vuelve a ACTIVE
    else vence la ventana sin disputa
        X->>V: FinalizeTransition, límite inferior >= deadline
        V-->>X: aceptada, estado IMPAIRED
        X->>V: RequestFinancialOperation
        V-->>X: rechazada (estado IMPAIRED)
    end
```

Cada transición usa una forma de transacción equivalente: un input del script, un output de continuación con el nuevo datum inline, los firmantes requeridos en `required_signers` y un intervalo de validez cuando la rama lo necesita. Los builders están en `RiftContract` (`off-chain/src/contract.ts`); la CLI expone `register`, `propose`, `confirm`, `dispute` y `finalize`.

## 6. Invariantes y evidencia

| # | Invariante | Aplicada por | Ejercitada por |
|---|---|---|---|
| 1 | La operación financiera solo funciona si `state == Active` | Rama `RequestFinancialOperation` | tests de operación permitida y rechazada; integración |
| 2 | Un NFT por despliegue | `mint`: se consume seed UTxO, cantidad 1 | `register_mints_and_locks_active` |
| 3 | El NFT queda en el script y el `Value` completo no cambia | `continuation_matches` | todos los tests de gasto y regresiones contra drenaje |
| 4 | `Impaired` solo se alcanza mediante confirmación de quorum | `FinalizeTransition` exige `confirmed` | `quorum_confirm_fails_below_threshold` |
| 5 | No se finaliza antes del deadline | chequeo del límite inferior | tests antes y después del deadline |
| 6 | La evidencia se compromete antes de confirmar | propuesta y confirmación rechazan hash vacío | tests de evidencia vacía y confirmación |
| 7 | Solo se puede solicitar `Active → Impaired` | `ProposeAttestation` lo comprueba | `propose_attestation_fails_when_not_active` |
| 8 | El quorum puede retirar un reclamo no confirmado, pero un miembro puede proponerlo de nuevo inmediatamente (R2-2) | `Dispute` exige threshold; `ProposeAttestation`, uno | tests de retiro y PoC del evaluador |

## 7. Tests

| Suite | Ubicación | Cobertura | Comando |
|---|---|---|---|
| Unitarios on-chain | `on-chain/validators/rift.ak` | deadlines, éxitos y fallos de redeemers, retiro, drenajes de valor/lovelace y evidencia vacía | `just test-on-chain` |
| Unitarios del escrow | `on-chain/validators/rift_credit_gate.ak` | referencia Active, revisión e impairment, identidad NFT, dirección incorrecta, firma del beneficiario y múltiples inputs | `just test-on-chain` |
| Unitarios off-chain | `off-chain/src/contract.test.ts` | encoding del datum, orden de campos, tags y sentinels | `just test-off-chain` |
| Disponibilidad de attesters | `off-chain/src/attester-availability.test.ts` | capacidad regional, relevo, duplicados, SLA, créditos de servicio y pago independiente del resultado | `just test-off-chain` |
| Replay de disponibilidad | `off-chain/src/attester-availability-demo.ts` | asignación primaria, relevo, desborde y pago por intervención independiente del hallazgo | `npm run demo:availability --prefix off-chain` |
| End-to-end | `off-chain/src/contract.integration.test.ts` | registrar, liberar escrow en Active, rechazar en revisión, confirmar, esperar, finalizar y rechazar en Impaired sobre Yaci | `just test-integration` |

### Límites de la evidencia

- El end-to-end necesita `yaci-devkit`. Sin él, `just test-integration` ejecuta solo un smoke check y puede terminar correctamente; un resultado verde no demuestra que corrió el ciclo completo.
- El end-to-end usa una sola wallet como funder, attestador y único miembro del quorum (`threshold = 1`). Los umbrales con múltiples firmantes están cubiertos por unit tests on-chain con signatarios fabricados.
- El test de devnet construye una disputa temporal para la evaluación del script y finaliza después del vencimiento. Una disputa confirmada dentro de un bloque queda fuera de esta integración.
- CI construye y prueba los componentes de contratos y compila el frontend, pero no ejecuta el end-to-end con Yaci. Ese flujo todavía requiere `yaci-devkit` localmente.

## 8. Configuración y redes

| Variable | La lee | Significado |
|---|---|---|
| `CARDANO_NETWORK` | todos | `preview`, `preprod` (objetivo de la hackathon) o `mainnet` |
| `INDEXER_URL` | off-chain | La escribe `just -f devnet/Justfile dev`; si existe, usa devnet local |
| `BLOCKFROST_PROJECT_ID` | off-chain, frontend | Se usa cuando no hay devnet local |
| `DEMETER_API_KEY` | off-chain | Provider de fallback si no existen los anteriores |
| `RIFT_QUORUM_MEMBERS`, `RIFT_QUORUM_THRESHOLD`, `RIFT_CHALLENGE_WINDOW_MS` | CLI off-chain | Parámetros del validador para la CLI |

La selección de provider es: devnet local si existe `INDEXER_URL`, luego Blockfrost y luego Demeter. El frontend solicita la project ID de Blockfrost en la página o la lee de `frontend/.env.local`; ninguna clave se commitea.

```bash
just build                      # primero on-chain, para producir el blueprint
just test                       # unitarios + integración con devnet
just clean                      # elimina artefactos y blueprint/plutus.json
just -f devnet/Justfile dev     # devnet persistente, escribe INDEXER_URL en .env
just frontend                   # demo en el navegador
```

`vercel.json` construye primero `off-chain` y luego `frontend`, porque el frontend depende del paquete local `rift-off-chain`, y publica `frontend/dist` como sitio multipágina estático.

## 9. Alcance y limitaciones conocidas

Por diseño de esta entrega:

- **No hay un contrato financiero real.** `RequestFinancialOperation` modela la puerta de acceso, no un préstamo ni una hipoteca.
- **Un activo por despliegue.** El quorum está fijado como parámetro del validador y no proviene de un contrato de configuración compartido.
- **Demo con una sola wallet.** El validador aplica M-de-N, pero todavía no se recopilan varias firmas en una misma transacción web.
- **No implementado:** `RECOVERED`, `RESOLVED`, `DESTROYED_WITH_RESIDUAL_RIGHTS`, autenticidad de fotos o documentos, valuación, integración con registros de propiedad y seguros.

Hallazgos relevantes:

- **R2-1 (corregido):** las continuaciones preservan el `Value` completo, incluido lovelace; las regresiones de drenaje fallaban antes del cambio y pasan después.
- **R2-3 (corregido):** se rechaza evidencia vacía al proponer y su regresión fue verificada en rojo antes del guard y en verde después.
- **F1 parcialmente abordado; R2-2 abierto:** el quorum puede retirar una propuesta individual no confirmada, pero un miembro puede proponerla de nuevo inmediatamente. No hay cooldown ni penalización.
- **F2 resuelto:** las disputas confirmadas vencen en el challenge deadline.
- **F3 resuelto:** `Dispute` exige un quorum separado de `challengers`/`challenge_threshold` para revertir un reclamo confirmado.
- **Abiertos:** F4 (el hash no valida formato ni contenido), F5 (`IMPAIRED` es terminal), R2-2 (repetición de propuestas), R2-5 (sin horizonte máximo para el challenge deadline), R2-6 (las policies desplegadas no se retiran mediante actualización del script) y R2-7 (credencial de stake de registro no restringida y UTxO competidor no verificado).

La [especificación formal](../spec/rift.md) contiene el alcance completo, las limitaciones y la evidencia asociada a cada hallazgo.
