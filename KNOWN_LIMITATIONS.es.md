# RIFT: limitaciones conocidas y trabajo pendiente de validación

Este es el registro visible de limitaciones de RIFT. Está enlazado desde el README, el modelo de negocio y el documento técnico para que la narrativa principal pueda explicar primero el valor construido sin esconder el trabajo pendiente.

El registro técnico normativo sigue en [`spec/rift.md` §8](spec/rift.md#8-known-limitations-and-open-findings), y la revisión adversarial consolidada está en [`docs/RED_TEAM_ROUNDS.md`](docs/RED_TEAM_ROUNDS.md). Este documento es un índice y un resumen accesible; no reemplaza esas fuentes.

## Qué está implementado

- La máquina de estados del activo RIFT y el consumidor escrow están implementados en Cardano.
- Un ciclo en preprod demuestra un retiro aceptado mientras el activo está `ACTIVE` y un retiro rechazado después de que pasa a `IMPAIRED`.
- Un verificador independiente lee el estado desplegado sin el SDK off-chain de RIFT ni una wallet conectada.
- La disponibilidad de attestadores existe como prototipo determinista off-chain que cubre capacidad regional, suplencias, límites de SLA, desborde y pago independiente del resultado.

## Alcance técnico todavía acotado por la hackathon

- El consumidor escrow modela la puerta financiera; no existe una integración productiva con lending, colateral o hipotecas.
- El quorum está fijado como parámetro del validador y la demo usa una wallet con `threshold = 1`; no está implementada la coordinación de varias wallets.
- Se despliega un activo por instancia de script, no muchos activos bajo settings compartidos y actualizables.
- No están implementados estados de recuperación, valuación, autenticidad de fotos o documentos, integración catastral ni seguros.
- El prototipo de disponibilidad no es una red operativa de profesionales, un mercado de reservas on-chain ni una garantía de servicio.

## Hallazgos abiertos del protocolo

- **F1 / R2-2:** el quorum puede retirar una propuesta no confirmada, pero un miembro puede volver a proponerla inmediatamente y bloquear otra vez la puerta financiera.
- **F3:** los reclamos confirmados usan un quorum separado de impugnadores, pero el validador no exige que sus claves sean disjuntas de las de los attestadores. La independencia sigue siendo una decisión de despliegue y responsabilidad.
- **F4:** las referencias de evidencia deben ser no vacías, pero siguen siendo opacas; el formato y el contenido requieren controles independientes del consumidor.
- **F5:** `IMPAIRED` es terminal en esta versión. Recuperación o resolución requieren otro diseño de estados y autorizaciones.
- **F6:** si el quorum nunca alcanza el umbral requerido, un activo puede quedar `UNDER_REVIEW` indefinidamente sin una vía automática de abstención.
- **R2-5:** la ventana de impugnación no tiene un horizonte máximo.
- **R2-6:** un hash de script nuevo no retira las policies desplegadas anteriormente; los consumidores necesitan un plan explícito de migración y corte.
- **R2-7:** la credencial de stake del registro y la higiene frente a gastos concurrentes requieren una política de despliegue y evidencia actual en cadena antes de una integración financiera.

Los hallazgos resueltos también están registrados: R2-1 corrigió la preservación completa del valor/lovelace y R2-3 corrigió las propuestas con evidencia vacía. La especificación contiene los nombres de los tests y el alcance de la evidencia.

## Validación comercial y legal pendiente

- No se completaron entrevistas con clientes ni pruebas de precio.
- El comprador inicial se plantea como el responsable de riesgo, operaciones o producto de una plataforma de tokenización.
- El valor comercial esperado está en operar el servicio alrededor de un protocolo de estado abierto: onboarding, disponibilidad profesional, despacho, monitoreo, alertas e integraciones.
- El prototipo todavía no demostró una red de attesters cubierta, una integración con un prestamista real ni ahorros medibles frente al proceso manual.
- La fuerza legal de un estado `IMPAIRED` depende del contrato y la jurisdicción que lo adopten; la cadena no crea verdad legal por sí sola.
- Un depósito bloqueado en estado terminal requiere una resolución económica específica del protocolo: recuperación, liquidación, indemnización o asignación contractual. Esa resolución está fuera de la demo actual de escrow.

Estos gaps definen el trabajo de validación siguiente. No niegan la capacidad demostrada; delimitan lo que debe probarse antes de un despliegue productivo.

## Caminos de resolución propuestos

Lo que sigue son caminos técnicos y comerciales para abordar el alcance actual. No son afirmaciones de funcionalidades ya implementadas.

| Límite actual | Camino de resolución propuesto | Evidencia que todavía falta |
|---|---|---|
| No existe integración productiva con lending o colateral | Ejecutar un piloto con una plataforma de tokenización y un prestamista; publicar un contrato adaptador y una traza completa de integración | Contraparte real, adaptador desplegado y pruebas de fallos y migración |
| La demo usa una wallet y `threshold = 1` | Coordinar firmantes con wallets independientes, configurar roles disjuntos y publicar un ciclo multiparticipante | Varias wallets, evidencia de quorum y una impugnación reproducida independientemente |
| Attester Availability no es una red operativa | Convertir el planificador determinista en un servicio regional administrado con reservas, plazos SLA, suplencias y remuneración independiente del resultado | Profesionales incorporados, registros de despacho, métricas de respuesta y pruebas de precio |
| `IMPAIRED` es terminal y los fondos del escrow necesitan resolución | Agregar estados de recuperación, liquidación, indemnización o acuerdo contractual específicos del dominio en el protocolo consumidor, sin sugerir que RIFT resuelve solo la economía | Nueva máquina de estados, revisión legal, redespliegue y evidencia end to end de la liquidación |
| Las referencias de evidencia son opacas | Definir un sobre de evidencia con hashes de contenido, timestamps, credenciales del emisor y controles independientes del consumidor | Esquema interoperable, pruebas de manipulación y un verificador independiente |
| No están implementados un registro compartido, la migración ni el retiro de scripts | Incorporar un registro o factory versionado con políticas explícitas de corte y migración de consumidores | Nuevo diseño de validador, ensayo de migración y evidencia entre versiones |
| La agricultura es una hipótesis de expansión | Ejecutar un piloto con una cooperativa, aseguradora o plataforma de financiación agrícola sobre granos tokenizados u otro lote identificable | Entrevistas, datos de capacidad regional, simulación de incidentes y resultados de disposición a pagar |
| No hay ahorros medidos frente a la coordinación manual | Establecer una línea de base de mails, planillas y dashboards privados, y medir luego el tiempo hasta la determinación y hasta la consecuencia financiera | Pruebas operativas repetidas y métricas aprobadas por clientes |

Los proyectos anteriores pueden reducir el riesgo de implementación sin presentarse como funcionalidades de RIFT. MUSTER demuestra patrones deterministas de reserva de capacidad profesional; PROOF, VÉRTICE y VELO aportan experiencia relacionada en verificación independiente. Son repositorios separados. Sus módulos relevantes tendrían que adaptarse, integrarse y probarse nuevamente contra los contratos y el modelo de evidencia propios de RIFT.

Para los ejemplos de expansión entre sectores, ver [casos de uso y caminos de expansión de RIFT](docs/CASOS_DE_USO.md).
