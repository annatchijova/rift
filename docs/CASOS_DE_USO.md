# Casos de uso y caminos de expansión de RIFT

RIFT no se limita a los inmuebles. Es una capa de estado y gestión de riesgo para activos del mundo real tokenizados cuya condición física puede cambiar después de la emisión.

La plataforma de tokenización, la cooperativa, el prestamista o el operador del activo puede tener ya su propio token económico. RIFT no reemplaza esa emisión. Registra una identidad de activo vinculada, documenta determinaciones autorizadas sobre su condición y expone un estado que los contratos financieros integrados pueden consultar.

## El flujo comercial común

1. Una organización ya tokeniza, financia o administra un activo físico identificable.
2. La organización registra el activo en RIFT y vincula su identificador externo con la instancia de RIFT.
3. Profesionales autorizados presentan determinaciones con referencias a evidencia de respaldo.
4. El activo atraviesa `ACTIVE`, `UNDER_REVIEW` y, cuando el protocolo confirma la condición, `IMPAIRED`.
5. Un contrato consumidor de lending, escrow u otro servicio consulta el estado antes de liberar o aceptar fondos.
6. Inversores, contrapartes y auditores pueden inspeccionar de manera independiente el estado registrado y la evidencia transaccional.

RIFT aborda así el vacío operativo posterior a la tokenización: mantener alineado el significado financiero del activo con la última determinación autorizada registrada sobre su condición física.

## Caso de uso 1: inmuebles tokenizados

### El edificio se incendió

Una plataforma de tokenización emitió 2.000 tokens de inversión que representan derechos económicos vinculados con un edificio. Los tokens, las distribuciones y las cuentas de los inversores siguen existiendo on-chain aunque el edificio haya sufrido daños.

La plataforma registra el edificio en RIFT. Un prestamista o contrato escrow consulta el estado de RIFT antes de liberar un crédito o permitir un retiro de la garantía.

- `ACTIVE`: la operación integrada puede continuar.
- `UNDER_REVIEW`: un incidente informado activa una retención preventiva mientras profesionales autorizados lo evalúan.
- `IMPAIRED`: la condición fue confirmada conforme al quorum y las reglas de impugnación configuradas.

RIFT no decide si el edificio se incendió ni reemplaza a la plataforma de tokenización, la aseguradora o el prestamista. Registra quién estaba autorizado para determinar la condición, qué evidencia fue referenciada, qué proceso de impugnación se aplicó y qué consecuencia debe imponer un contrato integrado.

## Caso de uso 2: granos tokenizados usados como garantía

### El silo se inundó

Una cooperativa almacena granos en un silo y una plataforma emite tokens que representan ese inventario. Un prestamista acepta los tokens como garantía para una línea de crédito.

RIFT no emite los tokens del grano. Registra el lote identificable y proporciona un estado que el contrato financiero del prestamista puede consultar.

1. El lote se registra como `ACTIVE`.
2. El prestamista puede liberar fondos mientras la comprobación del estado integrado sea satisfactoria.
3. Una inundación, contaminación u otro incidente pone en riesgo el grano físico.
4. Un agrónomo, inspector de granos o laboratorio autorizado presenta una determinación y una referencia a evidencia.
5. El lote pasa a `UNDER_REVIEW`, de modo que nuevas liberaciones integradas pueden bloquearse mientras se evalúa el reclamo.
6. Después de la confirmación por quorum y del período de impugnación, el lote vuelve a `ACTIVE` o pasa a `IMPAIRED`.

Este ejemplo muestra por qué RIFT no es un producto exclusivamente inmobiliario. La agricultura es un camino de expansión especialmente fértil: los incidentes físicos pueden afectar muchos activos a la vez, la elegibilidad financiera puede cambiar rápidamente y las organizaciones pueden necesitar una red regional previamente organizada de agrónomos, inspectores, operadores de drones y laboratorios.

La oportunidad agrícola es una hipótesis de negocio, no una afirmación de que RIFT ya haya construido una red agrícola de despacho ni validado la disposición a pagar. La capa actual de Attester Availability es un prototipo determinista off-chain. Un producto agrícola futuro podría combinar reservas de capacidad regional, compromisos de tiempo de respuesta, suplencias, remuneración independiente del resultado y transiciones de estado en RIFT.

## Por qué importa el mismo protocolo en distintos sectores

El incidente cambia, pero el problema de coordinación mantiene una estructura reconocible:

| Sector | Activo tokenizado o registrado | Incidente de ejemplo | Consecuencia financiera |
|---|---|---|---|
| Inmuebles | Participaciones sobre propiedades | Incendio, daño estructural u ocupación | Retención de crédito, garantía o distribución |
| Agricultura | Inventario de granos o recibos de depósito | Inundación, contaminación o daño de cultivos | Decisión sobre línea de crédito, retiro del silo o seguro |
| Infraestructura | Equipos o participaciones de proyectos | Falla, cierre o evento destructivo | Decisión de financiación, hito o mantenimiento |
| Activos industriales | Maquinaria o inventario | Avería, contaminación o pérdida | Elegibilidad de garantía o retención de pago |

Estos son caminos de expansión, no funcionalidades adicionales que el prototipo presentado declare implementadas. El mismo patrón de RIFT puede adaptarse cuando se definan el contrato consumidor, los profesionales autorizados, las reglas de evidencia y la resolución económica del dominio correspondiente.

## Qué compraría un cliente futuro

El dato público no es todo el servicio. Un cliente podría pagar por la capa operativa que lo rodea:

- alta de activos y vinculación con los identificadores existentes del cliente;
- disponibilidad regional de profesionales y despacho de incidentes;
- recepción de evidencia, monitoreo y notificaciones;
- adaptadores de integración para contratos de lending, escrow o marketplaces;
- verificación independiente y soporte de auditoría;
- procedimientos de resolución específicos del dominio después de una afectación confirmada.

El primer experimento comercial debería medir el tiempo entre una determinación autorizada y la aplicación de su consecuencia financiera, junto con el costo y el tiempo de respuesta del proceso manual que reemplaza.

Ver [`KNOWN_LIMITATIONS.es.md`](../KNOWN_LIMITATIONS.es.md) para conocer el alcance actual del prototipo y los caminos de resolución propuestos.
