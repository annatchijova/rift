# RIFT: modelo de negocio

*[English](BUSINESS_MODEL.md)*

> **Estado de este documento.** Es un modelo de negocio propuesto para la
> hackathon, no uno validado. No se hicieron entrevistas con clientes ni
> pruebas de precio. El tamaño de mercado, la competencia directa y el peso
> legal sí se contrastaron, cada uno contra un dato fechado y con fuente en
> vez de inventado -- ver la
> [investigación de mercado](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)
> (en inglés), que también deja registrado dónde una hipótesis inicial
> necesitó corrección. Lo que sí está respaldado más allá de esa
> investigación es la capacidad técnica sobre la que se apoya este modelo,
> descripta en [`TECHNICAL.md`](TECHNICAL.md).

Para el registro completo de limitaciones y el trabajo de validación pendiente,
ver [`KNOWN_LIMITATIONS.es.md`](../KNOWN_LIMITATIONS.es.md). Este documento
mantiene el foco comercial en el comprador, el dolor operativo y el camino
desde el prototipo demostrado hasta una integración paga.

## 1. El problema

Los activos del mundo real se tokenizan para poder comerciarlos, financiarlos
o usarlos como garantía. El token está en la cadena; el activo no. Cuando el
activo cambia físicamente (un incendio, una inundación, una falla
estructural), el token no se entera. Un protocolo sigue prestando contra una
casa que se quemó, salvo que alguien con llaves de administrador intervenga a
mano.

Esto ya pasó, y ahora la escala es medible: RealT (Ethereum/Gnosis) levantó
unos US$140M de entre 14.000 y 22.000 inversores sobre ~700 propiedades en
Detroit, pagando dividendos sobre propiedades que la ciudad demandó por
inhabitables -- la prensa reportó que se siguieron pagando dividendos sobre
propiedades que no cobraban renta hacía meses. Un fideicomisario designado
por la corte tomó control en abril de 2026; RealT anunció la liquidación
voluntaria el 2026-07-02. El escrow de liquidación reportado ronda los
US$640.000 -- unos **US$45 por inversor** contra los US$140M levantados,
antes de que se resuelva ninguna venta de propiedad (Cryptobriefing,
2026-07; cruzado contra la revisión 2026 de Realopen). La falla fue en
parte de gestión, no solo de información — pero un estado verificable
on-chain que los contratos financieros pudieran consultar habría hecho
visible ese hueco mucho antes de que lo hiciera una demanda judicial, y la
brecha de US$140M contra US$640K es lo que cuesta en la práctica, no en
teoría, que "el token siga cotizando después de que el activo dejó de ser
lo que representaba".

Las dos respuestas habituales tienen un punto débil:

| Enfoque | Punto débil |
|---|---|
| Un operador central cambia un indicador | Decide una sola parte, sin proceso público, y puede hacerlo en silencio |
| Un oráculo o una IA "decide" qué pasó | La cadena toma un juicio automático sobre el mundo físico como un hecho |

**Tamaño de mercado, con honestidad.** La cifra de "US$4T en real estate
tokenizado para 2035" que suele citarse (Deloitte) es mayormente deuda
tokenizada, no activos en cadenas públicas, y es una proyección a 2035, no
un dato actual. El número relevante para este pitch es el de activos del
mundo real on-chain sin stablecoins (~US$38B, rwa.xyz vía Coinpaprika, ago.
2026), del cual el inmobiliario es un porcentaje de un solo dígito junto
con crédito privado y acciones; el total de RWA en Cardano ronda los
US$55M. Las fuentes completas y el resto de las hipótesis contrastadas
están en la
[investigación de mercado](https://rift-beta-lac.vercel.app/docs/rift-business-model-research.pdf)
(en inglés). RIFT es una apuesta acotada y temprana sobre un mercado todavía
chico on-chain, no una porción de una cifra multi-billonaria que en su
mayoría todavía no existe en una cadena pública.

Fuentes citadas en la investigación · [Deloitte](https://www.deloitte.com/global/en/insights/industry/financial-services/financial-services-industry-predictions/2025/tokenized-real-estate.html) · [Coinpaprika](https://coinpaprika.com/it/education/rwa-crypto-market-size/) · [Tokenance / Cardano Foundation](https://cardanofoundation.org/case-studies/tokenance) · [City of Detroit](https://detroitmi.gov/node/95631) · [Wyoming SF0125](https://www.wyoleg.gov/2019/Enroll/SF0125.pdf).

## 2. Qué ofrece RIFT

RIFT es una **capa de estado** para activos del mundo real tokenizados. No
decide qué pasó en el mundo. Convierte una **determinación autorizada y
auditable** en un **estado on-chain** que otros contratos tienen que respetar.

**La novedad comercial no es otro feed de precios ni un «oráculo de IA».**
RIFT gobierna el estado del activo con una consecuencia eUTxO: un activo
tokenizado puede pasar a `UNDER_REVIEW` o `IMPAIRED` mediante un quorum y una
ventana de impugnación, y un contrato downstream de escrow o préstamo puede
negarse a operar leyendo ese UTxO como `reference_input`, sin gastar ni
trabar el UTxO de estado. La novedad es volver legible para los contratos
expuestos económicamente a él un cambio en la condición física del activo.

**Por qué ahora, en Cardano.** El mercado de RWA tokenizados de Cardano sigue
siendo de unos US$55M y el lending de Cardano ronda los US$34M de TVL; ningún
protocolo de préstamos relevado acepta inmuebles tokenizados como garantía.
Ese mercado chico es la oportunidad, no una razón para atribuirnos adopción
que todavía no ocurrió: lo que falta es un estado del activo creíble y
verificable que prestamistas, fiduciarios y mercados secundarios puedan
consultar antes de actuar. La primera prueba de RIFT es la transición de
estado y el consumidor por reference input; la primera integración real aún
hay que construirla.

- **Quién determina:** un conjunto identificado de attestadores (por ejemplo
  inspectores o peritos matriculados), por quorum.
- **Cómo:** un proceso público on-chain: reclamo con hash de la evidencia,
  confirmación del quorum, ventana de disputa y después firmeza.
- **Qué se sigue:** el estado del activo (`ACTIVE`, `UNDER_REVIEW`,
  `IMPAIRED`) habilita o bloquea lo que los contratos financieros pueden hacer
  con él.

> La cadena nunca decide qué pasó en el mundo. Decide qué se sigue una vez que
> una determinación autorizada dice qué pasó.

## 3. Cómo circula el valor

```mermaid
flowchart LR
    OWN["Dueño del activo /<br/>plataforma de tokenización"]
    ATT["Attestadores<br/>inspectores, peritos"]
    RIFT["Capa de estado RIFT<br/>en Cardano"]
    FIN["Protocolos financieros<br/>prestamistas, mercados"]
    INV["Inversores /<br/>tenedores del token"]

    OWN -- "registra el activo,<br/>paga el registro" --> RIFT
    ATT -- "determinaciones firmadas" --> RIFT
    RIFT -- "parte del arancel<br/>por determinación" --> ATT
    RIFT -- "estado verificado,<br/>legible por cualquier contrato" --> FIN
    FIN -- "arancel de integración / uso" --> RIFT
    FIN -- "garantía con un<br/>estado verificable" --> INV
```

## 4. Segmentos de clientes y propuesta de valor

Cuatro grupos se benefician de RIFT. Uno solo es el comprador: quien se da
de alta y paga es el responsable de riesgo, operaciones o producto de una
plataforma de tokenización, porque perder credibilidad sobre sus propios
tokens es *su* problema a resolver. Prestamistas, attestadores e inversores
se benefician de que ese estado exista, pero ninguno tiene un motivo propio
para ser quien registra un activo y paga por eso — confundir "quién se
beneficia" con "quién compra" es cómo un pitch acotado termina siendo
cuatro pitches vagos.

**Cuña inicial.** Empezar con una plataforma de tokenización inmobiliaria o
un fideicomiso que ya coordina inspecciones periódicas y necesita que un
protocolo financiero downstream verifique `ACTIVE` antes de liberar fondos.
En Argentina, una estructura que opere dentro del sandbox de la CNV (por
ejemplo, los marcos asociados a RG 1069/1081) es un camino concreto de
descubrimiento, no una afirmación de aprobación regulatoria. El primer
candidato de integración es un protocolo cardaniano de préstamos P2P o
garantías como FluidTokens: es candidato, no socio. Eso le da a RIFT un
comprador, un dolor operativo y un límite contractual medible, en vez de
intentar venderle a todo participante de RWA al mismo tiempo.

| Segmento | Su problema | Qué le da RIFT |
|---|---|---|
| **Plataformas de tokenización** (primero inmobiliario) -- **el comprador** | Sus tokens pierden credibilidad si no reflejan lo que le pasa al activo | Un estado estándar y auditable para cada activo que emiten |
| Prestamistas y protocolos DeFi que aceptan RWA como garantía | No ven el daño físico y tienen que confiar en un operador | Un estado que su contrato puede consultar: sin `ACTIVE`, no hay operación |
| Attestadores (inspectores, peritos, liquidadores) | Sus informes quedan en PDFs sobre los que nadie puede actuar automáticamente | Trabajo pago cuya firma tiene un efecto directo y registrado on-chain |
| Inversores / tenedores | No pueden verificar cómo se tomó una decisión sobre el activo | Un rastro público: quién reclamó, con qué evidencia, quién confirmó y cuándo |

## 5. Hipótesis de ingresos

Ninguna tiene precio ni está probada. Son las opciones que la arquitectura
permite, ordenadas según qué tan directamente se desprenden de lo que existe
hoy.

1. **Arancel por registro de activo.** Lo paga la plataforma al registrar un
   activo (`Register`). Corresponde uno a uno a una transacción que ya existe.
2. **Arancel por determinación.** Se cobra por cada revisión completa
   (propuesta → confirmación → firmeza o disputa), con una parte para los
   attestadores que firmaron. Corresponde a transacciones existentes; el
   reparto del arancel no está implementado.
3. **Arancel de integración para protocolos financieros.** Para prestamistas
   y mercados que condicionan operaciones al estado RIFT. Requiere la
   integración real con un contrato de préstamo, que todavía no existe (ver §7).
4. **Gestión de la red de attestadores.** Alta, verificación de credenciales y
   responsabilidad del conjunto de attestadores. Es un negocio de servicios
   alrededor del protocolo, no parte del contrato.

5. **Suscripción de disponibilidad de attestadores.** Una plataforma puede
   pagar turnos regionales cubiertos por profesionales habilitados titulares y
   suplentes, con plazos de respuesta, límites de capacidad y una regla de
   crédito de servicio ante una cobertura incumplida. La guardia se remunera
   por estar disponible, la intervención por el trabajo realizado y ninguno de
   los dos pagos depende de que la determinación resulte en `Impaired` o
   `Active`. El planificador off-chain de
   `off-chain/src/attester-availability.ts` es el primer prototipo de este
   servicio. Todavía no crea un registro on-chain, una nómina ni una garantía.

El servicio de disponibilidad responde una pregunta comercial que el estado
público no resuelve por sí solo: quién aceptó responder cuando varias
propiedades necesitan una inspección al mismo tiempo. El piloto debería medir
acuse dentro de plazo, demanda desbordada, suplencias, coberturas incumplidas,
tiempo entre respuesta y determinación y gasto total frente al proceso actual
de despacho de la plataforma.

**Camino de expansión: capacidad profesional reservada.** La Parte 2 extiende
el servicio de disponibilidad desde un roster cubierto hacia un producto de
capacidad acotada. El comprador reserva una cantidad definida de unidades de
inspección o respuesta para una ventana regional futura, con precio, clase de
habilitación, máximo de casos simultáneos, SLA de acuse y cobertura titular y
suplente. La capacidad puede agruparse entre profesionales que aceptaron las
mismas condiciones: el comprador asegura disponibilidad sin emplear a cada
especialista a tiempo completo ni negociar desde cero durante el incidente.
Si cambia la demanda, una reserva no usada puede reasignarse antes de su
vencimiento según las reglas acordadas; no es una reventa ni un reembolso
automático.

Es un segundo producto, no una afirmación sobre lo que ya hace el validador.
El planificador off-chain actual modela turnos, capacidad, suplencias,
desborde y pago independiente del hallazgo. Un servicio futuro podría sumar
un registro de reservas, recibos de despacho y un crédito de servicio con tope
por una cobertura incumplida. No debe convertir disponibilidad, colateral o
un SLA incumplido en una determinación automática de `IMPAIRED`: despacho y
condición del activo siguen siendo registros y decisiones separadas.

**El primer cobro más limpio.** Cobrarle a la plataforma por alta del activo
y disponibilidad/operación continua, no por el evento que descubre un daño.
Un portafolio sano puede tener pocos o ningún deterioro, mientras que la
inspección es un costo profesional que se paga dentro del arreglo operativo.
Una suscripción por activo o un arancel de alta hace que el comprador pague
por el servicio permanente que recibe; el arancel por determinación puede
quedar como opción secundaria a medir, y el arancel de integración puede
sumarse cuando un prestamista use realmente el estado. Todavía no hay un
precio validado: el piloto debe medir por separado alta, cobertura, trabajo
profesional e integración.

**Sobre el precio del arancel por determinación.** Una tasación/inspección
profesional cuesta entre US$300-500 en EE.UU. (o ARS 80.000-250.000 en
Argentina) — ese es el costo del trabajo físico del attestador, no un techo
contra el que deba competir el arancel de RIFT. Una referencia más cercana
es lo que cobra un oráculo por un reporte verificado on-chain: Chainlink
Functions cobra entre US$0,03 y US$4 por pedido; un ejemplo de pull-oracle
en Cardano (Charli3) ronda unos pocos ADA por pedido agregado. El arancel
propio de RIFT debería ser una fracción chica del costo de inspección del
attestador, probablemente cobrado a la plataforma en el registro (donde ya
absorbe aranceles de listado del 3-10%) en vez de por determinación al
dueño del activo. Nada de esto es precio validado — es un ejercicio de
referencia con aranceles comparables, no demanda probada con clientes.

**Escenario ilustrativo, no una proyección.** Una suscripción plana por
activo al momento del registro muestra la forma del ingreso, no un número
validado:

| Activos gestionados | A US$2/activo/mes | Ingreso anual |
|---:|---:|---:|
| 1.000 | US$2.000/mes | US$24.000 |
| 10.000 | US$20.000/mes | US$240.000 |
| 50.000 | US$100.000/mes | US$1.200.000 |
| 100.000 | US$200.000/mes | US$2.400.000 |

Esto es facturación bruta hipotética, no una proyección: el precio, los
costos y la disposición a pagar real siguen sin validar (§9). Tendría que
justificar su lugar con el servicio continuo alrededor del protocolo
abierto -- monitoreo, notificaciones, gestión del conjunto de attestadores,
manejo documental, soporte y mantenimiento de integraciones -- no solo con
el arancel por activo.

**La objeción obvia, respondida.** Si el estado de RIFT es público en
Cardano, ¿por qué alguien pagaría por leerlo? No lo haría -- y no es para
eso que sirve el arancel. Nadie paga por *consultar* el estado de un activo
RIFT; cualquiera puede, gratis, como hace `scripts/verify-preprod.mjs`. El
arancel es por *registrar y operar* un activo contra el protocolo: llevar
la relación con el attestador, mantener en orden la evidencia y los
documentos, sostener la configuración de quorum/challengers, y ser la
integración a la que realmente apunta el contrato de un prestamista. La
oportunidad comercial está en la capa de servicio alrededor de un
protocolo abierto, no en el acceso a lo que ese protocolo produce.

## 6. Por qué Cardano, y por qué on-chain

- **Ejecución determinística.** Un validador acepta o rechaza; ningún
  operador puede pisar en silencio un estado firme.
- **Componibilidad.** El estado vive en el datum de un UTxO, así que cualquier
  otro contrato puede exigirlo en la misma transacción.
- **Rastro auditable por construcción.** Cada reclamo, confirmación y disputa
  es una transacción firmada, registrada en un bloque, que lleva el hash de la
  evidencia.
- **Encaje con eUTxO.** Un UTxO por activo y una transición de estado por
  transacción: el modelo calza muy bien con una máquina de estados.

## 7. De la demo al producto

Lo que existe hoy y lo que necesitaría un cliente que pague:

| Existe (hackathon) | Hace falta para un producto |
|---|---|
| Máquina de estados `ACTIVE → UNDER_REVIEW → IMPAIRED`, tests on-chain, test end-to-end en devnet | `RECOVERED` y otros estados de salida; hoy `IMPAIRED` es terminal |
| Chequeo de quorum M-de-N en el validador | Flujo de firma multiparte: cada attestador firma desde su propia wallet |
| Una operación financiera modelada que queda bloqueada | Un contrato real de préstamo o garantía que lea el estado RIFT |
| Un activo por despliegue | Muchos activos bajo una configuración de quorum compartida y actualizable |
| F1 mitigado para una propuesta; un miembro puede volver a proponer de inmediato (R2-2). F3 está parcialmente atendido: los reclamos confirmados usan un quorum separado de impugnadores, pero la disyunción de listas no se exige. Siguen abiertos F4–F5 y R2-2, R2-5–R2-7 ([`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)) | Disyunción exigida on-chain, controles contra propuestas repetidas, límites al plazo, políticas legacy y destino de recompensas |
| — | Marco legal: responsabilidad de los attestadores, reconocimiento del estado on-chain por tribunales y registros |

## 8. Riesgos

- **El problema del oráculo se traslada, no se resuelve.** RIFT hace que el
  proceso de determinación sea responsable y auditable; no hace honestos a los
  attestadores. La colusión dentro de un quorum es un riesgo real, que se
  mitiga sólo con la elección de quiénes lo integran y con responsabilidad
  legal, no con código. Hay precedente directo de esta falla: en marzo de
  2025 un mercado de Polymarket (oráculo optimista de UMA) de US$7M sobre un
  acuerdo de minerales EE.UU.-Ucrania se resolvió "sí" sin que ese acuerdo
  hubiera ocurrido, y usuarios atribuyeron ~25% del voto decisivo a un solo
  holder. Ese precedente expuso el problema de colapso de autoridad que F3
  debía evitar. El validador actual ya no usa una sola regla de autorización
  para toda disputa: retirar una propuesta no confirmada usa
  `members`/`threshold`, mientras que revertir un reclamo confirmado antes de
  su deadline usa `challengers`/`challenge_threshold`. El validador todavía
  no comprueba que las dos listas de claves sean disjuntas (`spec/rift.md`,
  F3), así que la independencia se configura y se sostiene con responsabilidad
  fuera del código; no la garantiza el protocolo. La colusión *dentro* del
  conjunto de impugnadores también sigue siendo posible, como en
  cualquier comité fijo. Y esto no es un caso aislado: los ataques de
  manipulación de precio/oráculo en DeFi pasaron de 12 en todo 2025 a 32 en
  2026 hasta inicios de septiembre -- casi se triplicaron en ocho meses, y ya
  son 1 de cada 8 hacks cripto, contra 1 de cada 17 en 2022 (datos de TRM
  Labs, vía shattered.io, 2026-09). La clase de bug de colapso de autoridad
  que F3 ataca es una porción creciente, no decreciente, de cómo DeFi
  realmente pierde dinero.
- **Reconocimiento legal.** Un estado `IMPAIRED` on-chain tiene efecto sólo en
  los contratos que decidan leerlo. Su peso fuera de la cadena depende de
  contratos y jurisdicciones. Ninguna jurisdicción relevada (Arizona,
  Tennessee, Wyoming, Suiza, Singapur) le da fuerza legal propia a un estado
  determinado por un tercero on-chain; lo que reconocen es una firma
  asegurada con blockchain como firma electrónica, y que un término
  contractual no pierde validez por estar en un smart contract. En
  Argentina, la firma con una clave de Cardano es firma electrónica según
  la Ley 25.506, no firma digital (que exige un certificador licenciado) —
  así que el peso legal tiene que venir de un contrato que nombre el estado
  de RIFT como disparador, no de la cadena en sí. Una propuesta concreta
  para validar con un abogado: el attestador firma su informe de inspección
  con firma digital real (certificador licenciado), y `evidence_hash`
  compromete *ese documento firmado* — la firma en Cardano entonces solo
  prueba la autorización dentro del protocolo, mientras el documento lleva
  el peso legal. El seguro paramétrico es el precedente más cercano a esta
  forma (un dato on-chain que dispara una consecuencia off-chain pactada de
  antemano, ej. los disparadores de reaseguro de Arbol basados en
  blockchain).
- **Adopción.** El valor crece con la cantidad de protocolos financieros que
  leen el estado RIFT; la primera integración es el primer hito. Ningún
  protocolo de préstamos en Cardano relevado acepta hoy inmuebles
  tokenizados como garantía. La integración más realista encontrada:
  **FluidTokens** (préstamos P2P en Cardano que aceptan NFTs como garantía,
  ~US$2,3M de TVL) — un NFT de estado de RIFT podría servir como esa
  garantía, con el contrato de préstamo leyendo el estado de RIFT como
  reference input, exactamente lo que `rift_credit_gate` ya demuestra. El
  mercado RWA propuesto (no confirmado en vivo) de Liqwid es un segundo
  candidato.
- **Oferta de attestadores.** El modelo necesita profesionales dispuestos a
  firmar on-chain y con una paga que lo justifique. En Argentina, las
  tasaciones bancarias y judiciales ya exigen un profesional matriculado
  (arquitecto, ingeniero civil o corredor matriculado) — ese régimen de
  matrícula y responsabilidad ya existente, no una credencial nueva
  específica para firmar on-chain, es lo que haría responsable a un
  attestador. No se encontró ningún seguro de responsabilidad profesional
  (E&O) que cubra firmas on-chain; es un hueco abierto, no uno resuelto.

## 9. Próximos pasos para validar

1. Construir la firma multiparte, para poder mostrar un quorum real.
2. Integrar con un contrato de préstamo o garantía en preprod — FluidTokens
   es el candidato concreto más realista encontrado (ver §8).
3. Hablar con plataformas de tokenización e inspectores para probar si las
   hipótesis de ingresos de §5 se sostienen, antes de fijar cualquier precio.
4. Validar con un abogado el mecanismo de evidencia con firma digital (§8)
   antes de apoyarse en él en cualquier despliegue real.

*Las afirmaciones de mercado, precio, legales y de competencia en este
documento vienen de investigar mercados comparables y fuentes nombradas,
no de datos propios de RIFT — ver las notas de investigación internas del
equipo para las citas. Lo que no esté citado acá debe tratarse como
hipótesis, no como hecho validado.*
