# RIFT

<p align="center"><img src="visual/Logotipo%20RIFT%20con%20corte%20dorado.png" width="280" alt="Logo de RIFT"></p>

[English](README.md) | **Español** | [Técnico (inglés)](docs/TECHNICAL.md) | [Técnico (español)](docs/TECHNICAL.es.md)

[![CI](https://github.com/annatchijova/rift/actions/workflows/ci.yml/badge.svg)](https://github.com/annatchijova/rift/actions/workflows/ci.yml)

**El edificio se incendió. Su token sigue cotizando.**

> One house. Two withdrawals.<br>
> Two different outcomes.<br>
> The same smart contract. The same property. A different asset state.

Una casa. Dos retiros. Dos resultados diferentes. El mismo smart contract. La
misma propiedad. Un estado distinto del activo.

¿Qué pasa cuando un activo del mundo real deja de ser lo que su token
representa? RIFT permite que los protocolos financieros hagan valer un
cambio en la condición de un activo del mundo real, autorizado de forma
independiente. Los protocolos financieros pueden comprobar si un activo
está `ACTIVE` antes de operar, y el validador bloquea la operación en el
momento en que el reclamo de un attestador pone el activo en revisión --
no recién cuando queda confirmado.

[Evidencia de ejecución](https://rift-beta-lac.vercel.app/es/index.html#execution-evidence) · [Demo](https://rift-beta-lac.vercel.app/es/app.html) · [Verificador](https://rift-beta-lac.vercel.app/es/verify.html) · [Modelo de negocio](docs/MODELO_DE_NEGOCIO.md) · [FAQ](https://rift-beta-lac.vercel.app/es/faq.html)

**¿Lo estás leyendo con un modelo?** Las 64 preguntas adversariales y sus
respuestas están en Markdown plano, no solo como página web:
[`docs/FAQ_ADVERSARIALES_ES.md`](docs/FAQ_ADVERSARIALES_ES.md) en este
repositorio, o [`/docs/faq.es.md`](https://rift-beta-lac.vercel.app/docs/faq.es.md)
y [`/docs/faq.en.md`](https://rift-beta-lac.vercel.app/docs/faq.en.md) desde el
sitio. Es el mismo contenido que la página de FAQ, generado desde la misma
fuente, con todos los enlaces absolutos para que el archivo se sostenga solo. · [FAQ adversarial](docs/FAQ_ADVERSARIALES_ES.md)

El sitio está en inglés y en español: la versión en español vive bajo `/es/` y cada página enlaza su contrapartida desde la navegación.

En preprod, el primer retiro liberó el depósito. Cuando la casa pasó a `IMPAIRED`, el mismo contrato rechazó el segundo retiro durante la evaluación.

[![Los dos retiros en preprod](visual/escrow-replay.png)](https://rift-beta-lac.vercel.app/es/index.html#execution-evidence)

## Corrida real en preprod, capturada en vivo (13-12-2026)

Esta la manejamos entre las dos de punta a punta en el frontend alojado --
Anna confirmando cada transacción en su propia wallet Lace, capturas de
ambas pantallas. El detalle completo por etapa con los hashes de
transacción está en el sitio: [evidencia de ejecución](https://rift-beta-lac.vercel.app/es/index.html#execution-evidence).
Todas las capturas de abajo: [galería completa](https://rift-beta-lac.vercel.app/gallery.html).

<table>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/wallet-connected.png" alt="Wallet Lace conectada al frontend en vivo, dirección y saldo visibles"><p align="center">Wallet conectada</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/lace-confirm-register.png" alt="Lace pidiendo confirmar la transacción de registro, con fee y colateral"><p align="center">Popup de confirmación Lace</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/finalize-impaired-house002.png" alt="RIFT-HOUSE-002, transición finalize confirmada, estado ahora Impaired"><p align="center">Finalize &rarr; Impaired</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/evidence-readme/cardanoscan-tx-history.png" alt="Confirmación independiente del historial de transacciones de la wallet en Cardanoscan"><p align="center">Confirmación independiente</p></td>
</tr>
</table>

El nombre completo es **Real-world Integrity & Financial Transitions**.

> La cadena nunca decide qué pasó en el mundo. Decide qué se sigue una vez que
> una determinación autorizada dice qué pasó.

## Modelo de negocio

> ## [Leé la investigación del modelo de negocio en PDF →](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)

> ## [Leé el modelo de negocio →](docs/MODELO_DE_NEGOCIO.md)
>
> **RIFT es infraestructura de gestión de riesgo para activos del mundo real
> tokenizados.** El comprador es el responsable de riesgo, operaciones o
> producto de una plataforma de tokenización: sus tokens pierden
> credibilidad en cuanto el activo subyacente cambia y el token no. Los
> attestadores matriculados firman determinaciones, y los prestamistas
> consultan un estado verificado antes de operar. Ingresos propuestos: un
> arancel por activo registrado y por determinación completada, compartido
> con los attestadores.

| Quién | Su problema | Qué le da RIFT |
|---|---|---|
| **Plataformas de tokenización -- el comprador** | Los tokens no reflejan lo que le pasa al activo | Un estado auditable para cada activo |
| Prestamistas y protocolos DeFi | No ven el daño físico | Un estado que su contrato verifica: sin `ACTIVE`, no hay operación |
| Attestadores (inspectores, peritos) | Informes sobre los que nadie puede actuar automáticamente | Firmas pagas con un efecto registrado on-chain |
| Inversores | No ven cómo se tomaron las decisiones | Un rastro público de quién reclamó, con qué evidencia y quién confirmó |

*Modelo propuesto: las líneas de ingreso son hipótesis, todavía sin precio ni
validación. El detalle, los riesgos y el camino de la demo al producto están en
el [modelo de negocio](docs/MODELO_DE_NEGOCIO.md), contrastado contra la
[investigación de mercado](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)
(en inglés), con un veredicto y un dato fechado y con fuente para cada
hipótesis.*

### ¿Por qué usar RIFT en vez de hacerlo a mano?

Una plataforma puede coordinar inspecciones y estados mediante mails, planillas
y un dashboard privado. Eso se vuelve caro y ambiguo cuando prestamistas,
inversores, inspectores y otros protocolos necesitan la misma respuesta. RIFT
ofrece un estado atribuible, un compromiso de evidencia, reglas de quorum, una
vía de verificación independiente y una consecuencia determinística que un
contrato consumidor puede comprobar. No reemplaza la tokenización de la
plataforma ni decide la verdad física; evita que cada contraparte tenga que
reconciliar manualmente la versión privada de la plataforma.

Por eso el comprador no paga por leer un dato público. El servicio propuesto
está alrededor del dato: alta de activos, disponibilidad profesional, despacho,
monitoreo, alertas e integraciones. La capa de disponibilidad actual es un
prototipo determinista; una red cubierta de profesionales y ahorros medibles
frente a la coordinación manual son el siguiente paso de validación comercial.

El estado es público. Una plataforma inmobiliaria podría pagar por coordinar inspecciones, recibir alertas y mantener su integración. A modo ilustrativo, 1.000 activos a USD 2 por mes generarían USD 24.000 brutos por año. El precio, los costos y la demanda quedan por validar.

RIFT no se limita a los inmuebles. La misma capa de estado y consecuencias puede servir para granos tokenizados, infraestructura, equipos y otros activos físicos cuya condición afecte la elegibilidad financiera. La agricultura es un camino de expansión especialmente fértil: los incidentes pueden afectar muchos activos a la vez y generar una demanda urgente de inspectores regionales calificados. Ver [casos de uso y caminos de expansión](docs/CASOS_DE_USO.md).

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
   después se abre una **ventana de disputa**. En el validador actual, un quorum de impugnadores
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
    UNDER_REVIEW --> ACTIVE: los impugnadores disputan el reclamo confirmado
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

## Tres capas, no una sola feature

| Capa | Qué demuestra | Estado |
|---|---|---|
| **Protocolo RIFT** | El estado físico de un activo puede tener consecuencias financieras determinísticas on-chain | Implementado: máquina de estados on-chain, escrow, demo en vivo en preprod |
| **Verificador independiente** | Nadie tiene que confiar en la UI ni en el SDK propio de RIFT para comprobar ese estado | Implementado: CLI (`scripts/verify-preprod.mjs`) y `/verify.html`, sin código compartido con la app |
| **Disponibilidad de attesters** | Que haya profesionales calificados realmente disponibles para emitir una determinación, incluso bajo carga | En desarrollo: prototipo off-chain determinístico |

RIFT verifica el estado del activo. El servicio de disponibilidad ayuda a
asegurar que haya profesionales calificados disponibles para actualizarlo.

**La pregunta que responde la capa de disponibilidad:** la autorización por
quorum resuelve *quién puede* confirmar una determinación; no dice nada
sobre qué pasa cuando una inundación afecta a 300 propiedades en una misma
región a la vez y todos los attestadores primarios ya están ocupados.
[`spec/attester-availability.md`](spec/attester-availability.md) (en
inglés) diseña una capa de despacho regional para eso: profesionales
primarios y de relevo sostienen turnos con capacidad reservada, los
incidentes se ofrecen con un plazo de confirmación, las ofertas sin
respuesta escalan a relevo, y el pago por disponibilidad (sostener
capacidad) se registra aparte del pago por intervención (trabajo
completado) -- así la compensación nunca depende de si la determinación
final dice `Impaired` o `Active`.

```
Incidente → Se asigna primario → Riesgo de incumplir el SLA → Relevo / desborde → Determinación → Transición de estado en RIFT
```

El primer planificador determinístico para esto ya existe en
[`off-chain/src/attester-availability.ts`](off-chain/src/attester-availability.ts),
cubierto por 8 tests unitarios (capacidad, escalado a relevo, límites de
SLA, incidentes duplicados, pagos en centavos enteros). Es la base
determinística para un futuro servicio operativo de disponibilidad; el límite
de implementación y los próximos pasos productivos están indexados en
[`KNOWN_LIMITATIONS.es.md`](KNOWN_LIMITATIONS.es.md).

## Qué demuestra esta entrega

- **Se muestra:** una operación aceptada mientras el activo está `ACTIVE` se
  rechaza una vez que está `IMPAIRED`, y el único camino a `IMPAIRED` pasa por
  la confirmación del quorum más una ventana de disputa vencida. Lo cubren
  tests unitarios on-chain y un test end-to-end contra un devnet local.
- Un [validador de escrow](spec/credit-gate.md) libera el depósito al
  beneficiario usando el NFT de estado como entrada de referencia, que queda
  disponible para otros consumidores.
- **Capacidad de quorum:** el contrato soporta M-de-N firmantes; la demo web
  ofrece el camino accesible con una wallet, mientras que la autorización
  multiparte está cubierta por los tests del validador.
- **Alcance y transparencia:** el registro completo de limitaciones está en
  [`KNOWN_LIMITATIONS.es.md`](KNOWN_LIMITATIONS.es.md), con el registro
  normativo en [`spec/rift.md`](spec/rift.md#8-known-limitations-and-open-findings)
  (en inglés).

## Tests y verificación

Verificación local actual:

| Comprobación | Resultado |
|---|---:|
| Checks on-chain de Aiken | 31/31 aprobados |
| Tests off-chain offline | 13/13 aprobados |
| Integración con devnet Yaci | 1 test de ciclo disponible; no ejecutado aquí porque no está instalado `yaci-devkit` |
| Build de producción del frontend | Aprobado |

Los 13 tests off-chain incluyen cinco tests del contrato y ocho tests
determinísticos del planificador de disponibilidad de attesters. El test de
integración Yaci se informa por separado y no se cuenta como aprobado en este
entorno. Para ejecutar el ciclo completo:

```bash
CARDANO_INIT_REQUIRE_DEVNET=1 just test-integration
```

**Los tests prueban que el código hace lo que dice. No encuentran lo que
no promete cubrir.** Antes de esta entrega, RIFT pasó por dos rondas
internas de red team buscando específicamente ese hueco -- 13 hallazgos en
total (`F1`-`F6`, `R2-1`-`R2-7`), con disposición actual registrada en
[`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md) (en inglés) y
[`spec/rift.md` §8](spec/rift.md#8-known-limitations-and-open-findings)
(en inglés), no descartados en silencio una vez encontrados:

- **Dos hallazgos se arreglaron con un test de regresión que falló antes
  del parche y pasó después**, no solo declarados arreglados: `R2-1` (una
  continuación podía drenar lovelace conservando el NFT de estado) y `R2-3`
  (un hash de evidencia vacío podía llegar a confirmación).
- **`F3` -- sin impugnador independiente** (el mismo quorum que confirma un
  reclamo también podía revertirlo) se marcó citando un precedente real, la
  resolución fallida de UMA/Polymarket por US$7M en marzo de 2025, y ya está
  resuelto.
- **Lo que sigue abierto está publicado, no escondido:** `F4`-`F6` y cuatro
  ítems `R2-*` siguen abiertos con su alcance exacto en `spec/rift.md` §8 --
  un hallazgo abierto documentado con honestidad vale más que una
  afirmación sin verificar de "totalmente seguro".

## Para empezar

Prerequisitos: [Node.js](https://nodejs.org) 20+,
[`just`](https://github.com/casey/just#installation), y
[Aiken](https://aiken-lang.org/installation-instructions) v1.1.24 (hace
falta solo para recompilar la parte on-chain -- el blueprint compilado ya
está commiteado, ver el atajo abajo).

```bash
git clone https://github.com/annatchijova/rift.git
cd rift
just build              # compila el contrato y el TypeScript
just test               # todos los tests; el end-to-end en devnet necesita yaci-devkit
just frontend           # demo web contra preprod con una wallet Lace
```

**¿Solo querés correr el frontend, sin tener Aiken instalado?** El
blueprint compilado (`blueprint/plutus.json`) ya está commiteado, así que
podés saltear por completo el build on-chain:

```bash
npm install --prefix off-chain && npm run build --prefix off-chain
npm install --prefix frontend && npm run dev --prefix frontend
```

Después abrí la URL que imprime Vite (típicamente `http://localhost:5173`),
o usá la copia alojada que está más abajo -- de cualquier forma vas a
necesitar tu propia clave de proveedor para preprod y una wallet Lace para
manejar la demo (ver abajo); la sección estática "Live on preprod" de la
portada no necesita ninguna de las dos.

## Probalo

`just frontend` abre la portada; desde ahí entrá a **Product demo**
(`/app.html`) para manejar la máquina de estados, o a **Verifier**
(`/verify.html`) para leer el estado de la cadena directo. Las dos te piden
un project id de Blockfrost para preprod en la misma página; no hay
ninguna clave guardada en el repo.

El frontend incluye [`frontend/.env.example`](frontend/.env.example) como
plantilla opcional. Copiala a `frontend/.env.local` —que está ignorado por
git— y completá `VITE_BLOCKFROST_PROJECT_ID` si querés precargar el campo del
provider; también podés ingresar la clave directamente en la página.

El popup de confirmación de Lace a veces abre en una ventana de Chrome
separada en lugar de flotar sobre la página -- si parece desaparecer después
de tocar un botón de acción, fijate si hay otra ventana del navegador antes
de reintentar. Mandar varias transacciones seguidas también puede mostrar un
error `CannotCreateEvaluationContext: Unknown transaction input` si la caché
de UTxOs de Lace todavía no se puso al día con la transacción anterior;
esperar unos segundos (o abrir la extensión de Lace una vez para forzar el
refresco) y reintentar lo resuelve. Ver `spec/rift.md` §8 (en inglés) para el
detalle.

**Alojado:** [rift-beta-lac.vercel.app](https://rift-beta-lac.vercel.app)
corre el mismo sitio construido desde este repo, con la landing, la demo
del producto y el verificador independiente.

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
- [`KNOWN_LIMITATIONS.es.md`](KNOWN_LIMITATIONS.es.md): registro visible de
  limitaciones técnicas, comerciales y legales, con enlaces a la evidencia
  normativa.
- [Investigación de mercado](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)
  (en inglés): cada hipótesis del modelo de negocio contrastada contra un
  dato fechado y con fuente -- tamaño de mercado, competencia directa, peso
  legal del estado `IMPAIRED`, precedente de colusión de quorum. Algunas
  hipótesis necesitaron corrección (la cifra de US$4T de tokenización citada
  seguido es sobre todo deuda, no inmuebles on-chain), y esas correcciones
  están en el modelo de negocio, no escondidas.
- [`docs/TECHNICAL.es.md`](docs/TECHNICAL.es.md): arquitectura, diseño del
  contrato, flujo de transacciones, tests y configuración en español.
- [`docs/TECHNICAL.md`](docs/TECHNICAL.md) (en inglés): la versión técnica
  completa en inglés.
- [`docs/FAQ_ADVERSARIALES_ES.md`](docs/FAQ_ADVERSARIALES_ES.md) y
  [`docs/FAQ_ADVERSARIALES.md`](docs/FAQ_ADVERSARIALES.md): 64 preguntas
  adversariales del jurado y respuestas acotadas por la evidencia, en español
  y en inglés. Es el mismo contenido que la
  [página de FAQ](https://rift-beta-lac.vercel.app/es/faq.html) y su
  [versión inglesa](https://rift-beta-lac.vercel.app/faq.html), generado desde
  una sola fuente para que los cuatro no puedan divergir. El sitio también
  sirve el Markdown, en
  [`/docs/faq.es.md`](https://rift-beta-lac.vercel.app/docs/faq.es.md) y
  [`/docs/faq.en.md`](https://rift-beta-lac.vercel.app/docs/faq.en.md), así las
  respuestas siguen legibles (y se le pueden pasar a un modelo) sin el sitio.
- [`spec/rift.md`](spec/rift.md) (en inglés): la especificación formal:
  actores, datum, redeemers, invariantes, limitaciones.
- [`docs/TOOLS.md`](docs/TOOLS.md) (en inglés): qué puede y qué nunca puede
  hacer una herramienta de IA dentro de RIFT.
- [`docs/JUDGE.md`](docs/JUDGE.md) (en inglés): una página, cinco
  criterios de evaluación, tres pruebas concretas con links en cada uno --
  la forma más rápida de chequear una afirmación.

## Despliegue (preprod)

Dos instancias en vivo. El historial completo de transacciones, las
verificaciones cruzadas contra la cadena real y el relato honesto de lo que
salió mal en el camino están en
[`spec/rift.md` §8.3-8.5](spec/rift.md#8-known-limitations-and-open-findings)
(en inglés).

**`RIFT-HOUSE-001`** (ventana de disputa de 1 hora) — llegó a `UnderReview`
(confirmada) y quedó ahí; ver §8.5 para entender por qué terminarla necesita
el build del validador previo al fix F2:

- Dirección del script: `addr_test1wp50qtknllvfylue79a52vngxnycv288t2v42a7xdxlflasfnhamr`
- Policy ID: `68f02ed3ffd8927f99f17b45326834c98628e75a995577c669be9ff6`
- Register: [`1ec4c07b…`](https://preprod.cardanoscan.io/transaction/1ec4c07bedc9ba15ca8baa27431c021ccb98337b96a2f8fc0181b5763d30386e) · Operación financiera (aceptada): [`f493ee2d…`](https://preprod.cardanoscan.io/transaction/f493ee2d961c99ec35d8b207fb0071a1be6f96f591e8bfd01d0e7f9c40008fb9) · Propose: [`d0cfaa14…`](https://preprod.cardanoscan.io/transaction/d0cfaa142d71264b0920918196fbae6291d8c890e46d97eb0738d71f14803546) · Confirm: [`21a053cc…`](https://preprod.cardanoscan.io/transaction/21a053cc2815f3581ca3ef2d6855d250bbaa96ed1b21e88aef30b22d85173bba)

**`RIFT-HOUSE-DEMO`** (ventana de 90s) — completó el ciclo **entero**,
incluido el credit gate, a los dos lados de `Active`:

- Dirección del script: `addr_test1wzzu0kv332axw9ascw2duta9yc5w5pnzacfnvq8gkeryr5gy27veu`
- Policy ID: `85c7d9918aba6717b0c394de2fa52628ea0662ee133600e8b64641d1`
- Register: [`98345f27…`](https://preprod.cardanoscan.io/transaction/98345f2717658fcf835433efe681d131941c40d410c07856becb5f1b54c41b02) · Propose: [`ff4c93c5…`](https://preprod.cardanoscan.io/transaction/ff4c93c5bf0eb98727cf3ad006d3f2dd48837e4f5a88e2a0fd8b5f59be3d75df) · Confirm: [`aaa05187…`](https://preprod.cardanoscan.io/transaction/aaa0518782c60b9cb3cee46106131f5b17529ce07463efe6b5ad211dee3568c7) · **Finalize (`Impaired`): [`8ac62c30…`](https://preprod.cardanoscan.io/transaction/8ac62c3048efcdd055512c37bc9af42efc8a37e01136535a483a7d9c4d0e4b23)**
- Dirección del script del credit gate: `addr_test1wqxtmqermhmwev7jpl8ftd4l5nnxk7s4wnwfry8mz2294ms09uqlp`
- Credit gate: depósito [`aa62ec16…`](https://preprod.cardanoscan.io/transaction/aa62ec160401fa6dbb859feb1a70785dfdb2cee825905d93f914e1799a467f90), liberación en `Active` (aceptada) [`1d424e9b…`](https://preprod.cardanoscan.io/transaction/1d424e9be36cf51d8a68c8653b4515bec747f5e19ababdcecd350503d93bcd5b), liberación en `Impaired` (rechazada por el validador, sin tx — ver §8.4). Un segundo depósito ([`85bbf685…`](https://preprod.cardanoscan.io/transaction/85bbf6858a4811ae1ac4205e8db5419c2f288e624e9df3e515820a6f5ab5e235)) quedó bloqueado en esa dirección — una ilustración en vivo de la limitación ya documentada: un depósito queda bloqueado indefinidamente una vez que el activo que referencia se vuelve terminal.

## Frontend anterior (histórico)

El sitio alojado de arriba es el frontend actual. Estas once capturas son de
la interfaz anterior, sin estilo y basada en formularios, usada para las
primeras corridas en preprod el 11-12-2026 -- quedan acá como contexto de
antes/después. Los tokens de proyecto de Blockfrost/Demeter están
censurados; todo lo demás (direcciones, hashes de transacción,
confirmaciones de Lace) es dato real de preprod, ya público on-chain.

<table>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/01-rift-register-redacted.png" alt="Frontend anterior: formulario de registro"><p align="center">Registro</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/02-rift-connected-redacted.png" alt="Frontend anterior: wallet conectada"><p align="center">Conectada</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/03-rift-lace-overview-redacted.png" alt="Frontend anterior con el panel de Lace abierto"><p align="center">Panel de Lace</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/04-rift-lace-connected-redacted.png" alt="Frontend anterior: Lace conectada, saldo tADA"><p align="center">Lace conectada</p></td>
</tr>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/05-rift-lace-register-redacted.png" alt="Frontend anterior: registro en curso"><p align="center">Registro (en curso)</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/06-rift-lace-confirm-redacted.png" alt="Popup de confirmación de transacción de Lace"><p align="center">Confirmación Lace</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/07-rift-lace-cbor-redacted.png" alt="Lace mostrando el CBOR crudo de la transacción sin firmar"><p align="center">CBOR en Lace</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/08-rift-lace-signed-redacted.png" alt="Lace: transacción firmada con éxito"><p align="center">Firmada en Lace</p></td>
</tr>
<tr>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/09-rift-financial-operation-redacted.png" alt="Frontend anterior: operación financiera enviada"><p align="center">Operación financiera</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/10-rift-credit-gate-redacted.png" alt="Frontend anterior: depósito de escrow del credit gate enviado"><p align="center">Depósito credit gate</p></td>
<td width="25%"><img src="https://rift-beta-lac.vercel.app/old-frontend/11-rift-status-countdown-redacted.png" alt="Frontend anterior: estado UnderReview con cuenta regresiva de la ventana de disputa"><p align="center">Cuenta regresiva</p></td>
<td width="25%"></td>
</tr>
</table>

## Equipo y créditos

Anna Tchijova (participación individual), con asistencia de LLMs (Claude,
Codex, Junie, ChatGPT, Gemini y Kimi) — ver
[`docs/AI_ASSISTANCE.es.md`](docs/AI_ASSISTANCE.es.md) para qué hizo cada
una. Ver también [`AUTHORS.es.md`](AUTHORS.es.md) para la autoría, la
transparencia sobre la asistencia de IA y la metodología de desarrollo, o
[`AUTHORS.md`](AUTHORS.md) para la versión en inglés. También están disponibles
la [contribución de red teaming de Codex](docs/RED_TEAM_CODEX.md) y la
[contribución de red teaming de Claude Code](docs/RED_TEAM_CLAUDE_CODE.md).
También están documentadas la [contribución de Junie](docs/RED_TEAM_JUNIE.md)
y la [revisión adversarial final de Kimi](docs/RED_TEAM_KIMI.md), que reabrió
el hallazgo F3.

Construido con [cardano-init](https://github.com/input-output-hk/cardano-init)
(Apache-2.0) y el chequeo de firmas Smart Wallet/Multisig de
[ContractsLibrary](https://github.com/input-output-hk/contracts-library)
(Apache-2.0, Copyright Input Output (Hong Kong) Ltd.), usado sólo para el
quorum de attestadores. Todo lo demás en `on-chain/validators/` y
`off-chain/src/` es trabajo nuevo para esta hackathon.

Las transacciones se arman con [MeshJS](https://meshjs.dev) y las firma una
wallet [Lace](https://www.lace.io) por CIP-30 -- cada transacción real que
aparece en este README se firmó desde Lace en preprod, no simulada.
