# RIFT

[English](README.md) | **Español** | [Técnico (inglés)](docs/TECHNICAL.md)

[![CI](https://github.com/annatchijova/rift/actions/workflows/ci.yml/badge.svg)](https://github.com/annatchijova/rift/actions/workflows/ci.yml)

**Real-world Integrity & Financial Transitions.** RIFT ata lo que una
operación financiera puede hacer con un activo del mundo real tokenizado (una
casa, en la demo) al estado físico verificado de ese activo.

> La cadena nunca decide qué pasó en el mundo. Decide qué se sigue una vez que
> una determinación autorizada dice qué pasó.

## Modelo de negocio

> ## [Leé el modelo de negocio →](docs/MODELO_DE_NEGOCIO.md)
>
> **RIFT es una capa de estado para activos del mundo real tokenizados.** Las
> plataformas registran activos, attestadores matriculados firman
> determinaciones, y los prestamistas consultan un estado verificado antes de
> operar. Ingresos propuestos: un arancel por activo registrado y por
> determinación completada, compartido con los attestadores.

| Quién | Su problema | Qué le da RIFT |
|---|---|---|
| Plataformas de tokenización | Los tokens no reflejan lo que le pasa al activo | Un estado auditable para cada activo |
| Prestamistas y protocolos DeFi | No ven el daño físico | Un estado que su contrato verifica: sin `ACTIVE`, no hay operación |
| Attestadores (inspectores, peritos) | Informes sobre los que nadie puede actuar automáticamente | Firmas pagas con un efecto registrado on-chain |
| Inversores | No ven cómo se tomaron las decisiones | Un rastro público de quién reclamó, con qué evidencia y quién confirmó |

*Modelo propuesto: las líneas de ingreso son hipótesis, todavía sin precio ni
validación. El detalle, los riesgos y el camino de la demo al producto están en
el [modelo de negocio](docs/MODELO_DE_NEGOCIO.md).*

## La idea en 30 segundos

Una casa se registra en Cardano como un token único que tiene un estado.

1. La casa está **`ACTIVE`**. Una operación financiera sobre ella se acepta.
2. Le pasa algo — un incendio, un terremoto, una ocupación ilegal, un daño
   por conflicto bélico, o cualquier otro evento físico. El contrato no
   codifica *qué tipo* de evento es: solo lleva un **hash de la evidencia**
   (informe de inspección, fotos, un expediente judicial o catastral, lo que
   corresponda al caso) y un estado reclamado. Un attestador autorizado
   presenta ese reclamo. La casa pasa a **`UNDER_REVIEW`**, y la operación
   financiera ya se rechaza.
3. No alcanza con un attestador, ni con una IA que diga "la casa parece
   destruida". Un **quorum** de attestadores tiene que confirmar el reclamo, y
   después se abre una **ventana de disputa**. Durante esa ventana el quorum
   puede disputar el reclamo y devolver la casa a `ACTIVE`.
4. Si la ventana se cierra sin disputa, el reclamo queda firme: la casa pasa a
   **`IMPAIRED`**, y el smart contract rechaza la operación que antes
   aceptaba.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE: se registra la casa
    ACTIVE --> UNDER_REVIEW: un attestador reporta cualquier evento (incendio,<br/>sismo, ocupación, daño bélico...) + hash de evidencia
    UNDER_REVIEW --> UNDER_REVIEW: el quorum confirma, se abre la ventana
    UNDER_REVIEW --> ACTIVE: el quorum disputa
    UNDER_REVIEW --> IMPAIRED: la ventana se cierra sin disputa
    note right of ACTIVE: operación financiera PERMITIDA
    note right of IMPAIRED: operación financiera RECHAZADA
```

**Quién decide qué:**

| Pregunta | Quién la responde |
|---|---|
| ¿Ocurrió el evento (incendio, sismo, ocupación, daño bélico, ...)? | Attestadores humanos, fuera de la cadena |
| ¿Cuántos tienen que estar de acuerdo y cuánto tiempo se puede disputar? | Reglas fijadas en el contrato |
| Una vez resuelto, ¿qué deja de estar permitido? | El validador de Cardano, de forma determinística |

## Qué muestra esta entrega y qué no

- **Se muestra:** una operación aceptada mientras el activo está `ACTIVE` se
  rechaza una vez que está `IMPAIRED`, y el único camino a `IMPAIRED` pasa por
  la confirmación del quorum más una ventana de disputa vencida. Lo cubren
  tests unitarios on-chain y un test end-to-end contra un devnet local.
- Un [validador de escrow](spec/credit-gate.md) libera el depósito al
  beneficiario cuando el activo está activo. Lee el NFT como entrada de
  referencia, que queda disponible para otros consumidores.
- **Quorum de la demo:** el contrato soporta M-de-N firmantes; la demo web
  firma con una sola wallet, así que corre el quorum con un único firmante.
- **Problemas abiertos conocidos:** están en
  [`spec/rift.md`](spec/rift.md#8-known-limitations-and-open-findings) (en
  inglés).

## Probalo

```bash
just build              # compila el contrato y el TypeScript
just test               # todos los tests; el end-to-end en devnet necesita yaci-devkit
just frontend           # demo web contra preprod con una wallet Lace
```

La demo web te pide un project id de Blockfrost para preprod en la misma
página; no hay ninguna clave guardada en el repo.

El popup de confirmación de Lace a veces abre en una ventana de Chrome
separada en lugar de flotar sobre la página -- si parece desaparecer después
de tocar un botón de acción, fijate si hay otra ventana del navegador antes
de reintentar. Mandar varias transacciones seguidas también puede mostrar un
error `CannotCreateEvaluationContext: Unknown transaction input` si la caché
de UTxOs de Lace todavía no se puso al día con la transacción anterior;
esperar unos segundos (o abrir la extensión de Lace una vez para forzar el
refresco) y reintentar lo resuelve. Ver `spec/rift.md` §8 (en inglés) para el
detalle.

## Verificalo de forma independiente

[`scripts/verify-preprod.mjs`](scripts/verify-preprod.mjs) lee el estado del
activo desplegado directo de la cadena -- sin `RiftContract`, sin Mesh, sin
código de la librería de este repo. Habla con un endpoint REST compatible con
Blockfrost y decodifica a mano los bytes CBOR del datum inline contra la
forma fija de `RiftDatum` en `rift.ak`, así quien lo revisa no tiene que
confiar en este código para saber en qué estado está realmente el activo.

```bash
BLOCKFROST_PROJECT_ID=<tu clave preprod o URL de Demeter> node scripts/verify-preprod.mjs \
  --address addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr \
  --unit 68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff652696674486f757365303031 \
  --tx 1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e
```

## Para saber más

- [`docs/MODELO_DE_NEGOCIO.md`](docs/MODELO_DE_NEGOCIO.md): problema,
  clientes, hipótesis de ingresos, riesgos y qué falta para pasar de la demo
  al producto.
- [`docs/TECHNICAL.md`](docs/TECHNICAL.md) (en inglés): arquitectura, diseño
  del contrato, flujo de transacciones, tests, configuración.
- [`spec/rift.md`](spec/rift.md) (en inglés): la especificación formal:
  actores, datum, redeemers, invariantes, limitaciones.
- [`docs/TOOLS.md`](docs/TOOLS.md) (en inglés): qué puede y qué nunca puede
  hacer una herramienta de IA dentro de RIFT.

## Despliegue (preprod)

`RIFT-HOUSE-001` / `RiftHouse001`, registrada `Active`:

- Dirección del script: `addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr`
- Policy ID: `68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff6`
- Transacción de registro: [`1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e`](https://preprod.cardanoscan.io/transaction/1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e)

## Equipo y créditos

Anna Tchijova (participación individual), con asistencia de LLMs (Claude,
Codex, Junie, ChatGPT y Gemini) — ver
[`docs/AI_ASSISTANCE.es.md`](docs/AI_ASSISTANCE.es.md) para qué hizo cada
una.

Construido con [cardano-init](https://github.com/input-output-hk/cardano-init)
(Apache-2.0) y el chequeo de firmas Smart Wallet/Multisig de
[ContractsLibrary](https://github.com/input-output-hk/contracts-library)
(Apache-2.0, Copyright Input Output (Hong Kong) Ltd.), usado sólo para el
quorum de attestadores. Todo lo demás en `on-chain/validators/` y
`off-chain/src/` es trabajo nuevo para esta hackathon.
