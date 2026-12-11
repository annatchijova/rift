# RIFT: modelo de negocio

*[English](BUSINESS_MODEL.md)*

> **Estado de este documento.** Es un modelo de negocio propuesto para la
> hackathon, no uno validado. No se hicieron entrevistas con clientes, pruebas
> de precio ni estimación de mercado, y por eso no hay cifras: cualquier
> número acá sería inventado. Lo que sí está respaldado es la capacidad técnica
> sobre la que se apoya, descripta en [`TECHNICAL.md`](TECHNICAL.md).

## 1. El problema

Los activos del mundo real se tokenizan para poder comerciarlos, financiarlos
o usarlos como garantía. El token está en la cadena; el activo no. Cuando el
activo cambia físicamente (un incendio, una inundación, una falla
estructural), el token no se entera. Un protocolo sigue prestando contra una
casa que se quemó, salvo que alguien con llaves de administrador intervenga a
mano.

Las dos respuestas habituales tienen un punto débil:

| Enfoque | Punto débil |
|---|---|
| Un operador central cambia un indicador | Decide una sola parte, sin proceso público, y puede hacerlo en silencio |
| Un oráculo o una IA "decide" qué pasó | La cadena toma un juicio automático sobre el mundo físico como un hecho |

## 2. Qué ofrece RIFT

RIFT es una **capa de estado** para activos del mundo real tokenizados. No
decide qué pasó en el mundo. Convierte una **determinación autorizada y
auditable** en un **estado on-chain** que otros contratos tienen que respetar.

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

| Segmento | Su problema | Qué le da RIFT |
|---|---|---|
| **Plataformas de tokenización** (primero inmobiliario) | Sus tokens pierden credibilidad si no reflejan lo que le pasa al activo | Un estado estándar y auditable para cada activo que emiten |
| **Prestamistas y protocolos DeFi** que aceptan RWA como garantía | No ven el daño físico y tienen que confiar en un operador | Un estado que su contrato puede consultar: sin `ACTIVE`, no hay operación |
| **Attestadores** (inspectores, peritos, liquidadores) | Sus informes quedan en PDFs sobre los que nadie puede actuar automáticamente | Trabajo pago cuya firma tiene un efecto directo y registrado on-chain |
| **Inversores / tenedores** | No pueden verificar cómo se tomó una decisión sobre el activo | Un rastro público: quién reclamó, con qué evidencia, quién confirmó y cuándo |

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
| F1 mitigado para una propuesta; un miembro puede volver a proponer de inmediato (R2-2). Siguen abiertos F2–F5 y R2-2, R2-5–R2-7 ([`spec/rift.md` §8](../spec/rift.md#8-known-limitations-and-open-findings)) | Disputas acotadas en el tiempo (F2), un impugnador independiente (F3), controles contra propuestas repetidas, límites al plazo, políticas legacy y destino de recompensas |
| — | Marco legal: responsabilidad de los attestadores, reconocimiento del estado on-chain por tribunales y registros |

## 8. Riesgos

- **El problema del oráculo se traslada, no se resuelve.** RIFT hace que el
  proceso de determinación sea responsable y auditable; no hace honestos a los
  attestadores. La colusión dentro de un quorum es un riesgo real, que se
  mitiga sólo con la elección de quiénes lo integran y con responsabilidad
  legal, no con código.
- **Reconocimiento legal.** Un estado `IMPAIRED` on-chain tiene efecto sólo en
  los contratos que decidan leerlo. Su peso fuera de la cadena depende de
  contratos y jurisdicciones.
- **Adopción.** El valor crece con la cantidad de protocolos financieros que
  leen el estado RIFT; la primera integración es el primer hito.
- **Oferta de attestadores.** El modelo necesita profesionales dispuestos a
  firmar on-chain y con una paga que lo justifique.

## 9. Próximos pasos para validar

1. Construir la firma multiparte, para poder mostrar un quorum real.
2. Integrar con un contrato de préstamo o garantía en preprod.
3. Hablar con plataformas de tokenización e inspectores para probar si las
   hipótesis de ingresos de §5 se sostienen, antes de fijar cualquier precio.
