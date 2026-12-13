# RIFT — FAQ Adversariales

> Estas son preguntas adversariales del jurado, no un FAQ decorativo. Cada respuesta se basa en la especificación, la implementación, la evidencia registrada en preprod o una limitación declarada explícitamente.

## Enlaces

- Documento GitHub: [FAQ_ADVERSARIALES_ES.md](https://github.com/annatchijova/rift/blob/master/docs/FAQ_ADVERSARIALES_ES.md)
- Documento inglés: [FAQ_ADVERSARIALES.md](https://github.com/annatchijova/rift/blob/master/docs/FAQ_ADVERSARIALES.md)
- Fuente del frontend: [frontend/faq.html](https://github.com/annatchijova/rift/blob/master/frontend/faq.html)
- Página Vercel: **ENLACE COMPLETAR — pendiente de deploy**

## Preguntas y respuestas

### 1. ¿Por qué Cardano específicamente? ¿Y no Ethereum, Solana u otro blockchain?

Tres propiedades del libro diario eUTxO de Cardano se ajustan directamente a este problema. El estado vive en un dato específico de una salida en lugar de en el almacenamiento global del contrato, por lo que uno UTxO es la máquina de estados de un activo. Un token nativo identifica esa salida sin ningún registro. Y una entrada de referencia permite que un contrato diferente lea el estado sin gastarlo, así que leer nunca compete por él.
La demostración de tesorería existe debido al tercero: rift_credit_gate libera su propia entrada mientras solo lee la salida de RIFT, que sigue estando disponible para cualquier otro consumidor en el mismo bloque. Esto es un argumento de que el diseño se ajusta aquí, no una afirmación de que algo similar no podría construirse en otro lugar - en una cadena basada en cuentas sería un lectura de almacenamiento con otra historia de concurrencia.
Fuentes: Reglas de referencia-entrada para tesorerías · Modelo de negocio §6

### 2. ¿Por qué RIFT necesita algún tipo de blockchain en absoluto?

Porque las partes no están de acuerdo sobre exactamente cuándo importa. La plataforma, el inspector, el prestamista y el titular del token tienen intereses diferentes en el momento en que se debe un pago. Grabar la determinación y comprobarla dentro de la transacción de gasto les da uno registro ninguno de ellos opera, y hace que la regla de elegibilidad acordada sea legal incluso si el dashboard propio de la plataforma está offline o su operador preferiría no aplicarse.
Fuentes: Visto general técnico

### 3. ¿Por qué no se utiliza una base de datos tradicional con informes de inspección firmados digitalmente?

Para un solo operador, una base de datos firmada es más económica y perfectamente adecuada. RIFT no es una mejor registro ni reivindica serlo.
La diferencia aparece cuando un protocolo externo tiene que aplicar la misma regla en su propia transacción. Una base de datos puede ser leída, pero no se puede convertir en un requisito previo para alguien más sin que esa persona confíe en el operador del registro. En la grabación preprod, las verificaciones de tesorería revisan la elegibilidad por sí mismas, con cada liberación, sin ningún operador en el bucle.
Los dos también no son exclusivos. El peso legal de una inspección proviene del informe firmado, no de la cadena, por lo que un despliegue plausible tiene al atestigador firmar el informe con una verdadera firma digital y comprometer la referencia del evidencia en ESE informe firmado.
Fuentes: Contrato de consumidor · Reconocimiento legal, modelo de negocio §8

### 4. ¿Qué ventajas trae el modelo eUTxO de Cardano a RIFT?

Una UTxO por activo y una transición por cada transacción: el modelo de libro diario ya es la máquina de estados, por lo que no hay almacenamiento compartido para serializar ni estado global para razonar. La validación también es determinista - el resultado de una transacción se puede computar a partir de la transacción y sus entradas antes de la presentación, lo que es por qué la liberación rechazada en la grabación preprod falló en la evaluación y produjo ningún hash de transacción en absoluto.
Fuentes: Máquina de estados y devolvedores

### 5. ¿En qué manera RIFT se beneficia de los activos nativos y las entradas de referencia de Cardano?

La política de emisión es una sola vez: requiere la inversión específica de un UTxO semilla para gastarse y una cantidad exactamente de uno, por lo que el estado del activo es identificable por ID de política y nombre de token sin ningún registro y no se puede duplicar.
Las entradas de referencia permiten que un consumidor autentique y lea ese resultado en la misma transacción en la que mueve su propio dinero. El validador de tesorería verifica el ID de política, el nombre del token y el identificador lógico del activo antes de leer el dato, y nunca gasta la salida - así que un número cualquiera de consumidores puede leer el mismo estado de manera concurrencia.

Fuentes: Invariante de unicidad · Verificación de identidad en la tesorería

### 6. ¿Cuál es el valor que RIFT aporta al ecosistema de Cardano?

Un patrón reutilizable - determinación autorizada, estado limitado por tiempo, cumplimiento por un validador diferente - y una referencia de consumidor con entrada de referencia trabajada que otros equipos pueden copiar, bajo Apache-2.0.
Escopado honestamente: El total de activos del mundo real tokenizado en Cardano es aproximadamente US$55M y ningún protocolo de préstamo de Cardano actualmente acepta bienes raíces como colateral. Esto es una apuesta temprana en un pequeño mercado on-chain, no impacto ecosistema ya entregado.
Fuentes: Investigación del mercado (PDF) · Riesgo de adopción

### 7. ¿Cuál es el problema real que RIFT resuelve?

El token del activo mantenido sigue comportándose como si nada hubiera pasado después de que el activo cambió físicamente. Un protocolo continúa prestando contra una casa que se ha quemado a menos que alguien con claves de administración interviene por mano - en silencio y sin un proceso público.
RIFT cierra esa brecha convirtiendo una determinación autorizada en un estado grabado que otros contratos verifican antes de actuar.

Fuentes: El problema, modelo de negocio §1

### 8. ¿Ha ocurrido este problema realmente en mercados de tokenización existentes?

Sí. RealT (Ethereum/Gnosis) pagó dividendos en aproximadamente 400 propiedades de Detroit que la ciudad demandó por estar inhabilitadas; una orden judicial detuvo finalmente el cobro del alquiler hasta que las propiedades cumplieron con el código, y un informe de investigación encontró que se seguían pagando dividendos en propiedades que no habían recolectado el alquilar en meses. RealT entró en liquidación voluntaria en julio de 2026.
Esa falla fue en parte operativa en lugar de puramente informativa, y el modelo de negocio lo dice. Lo que un estado verifiable on-chain agrega es que la brecha se vuelve visible para cualquiera que lea la cadena, mucho antes de que una demanda lo haga visible.

Fuentes: Precedente documentado · Investigación del mercado (PDF)*

### 9. ¿Por qué no pueden resolver este problema las soluciones oráculas existentes?

Un oráculo de precios responde a una pregunta que tiene una respuesta pública observable continuamente. "¿Es esta edificación habitable?" no tiene tal alimentación: requiere que alguien calificado vaya y mire. Un diseño de oráculo, por lo tanto, debe either inventar un juicio automático del mundo físico o envolver un juicio humano de todos modos.
RIFT no intenta ser la cosa que decide. Hace que el juicio humano esté autorizado, confirmado por cuórum, limitado en el tiempo, desafiado y ejecutable. El problema del oráculo se mueve, no se resuelve — el proyecto lo señala como un riesgo en lugar de afirmarlo de otra manera.

*Fuentes: Riesgos, modelo de negocios §8*

### 10. ¿Cuál es la diferencia entre RIFT y un registro tradicional de activos?

Un registro registra. RIFT registra y hace que el registro sea una condición de gasto para contratos que no tienen relación con quien lo opera. En la ejecución grabada, la comisión lee el estado como entrada de referencia y rechaza la liberación por su cuenta.

*Fuentes: Reglas de gasto en escrow*

### 11. ¿Puede RIFT soportar activos diferentes a la vivienda?

El contrato codifica ninguna noción de "casa" y ninguna taxonomía de eventos. Lleva un identificador lógico de activo, un estado y una referencia de evidencia opaca, por lo que la forma encaja con cualquier cosa cuya condición puede determinar un partido calificado — vehículos, equipos, commodities en almacenamiento.
Nada fuera de la vivienda ha sido modelado, probado o valorado. Esto es aplicabilidad del diseño, no soporte demostrado.

*Fuentes: Datum y parámetros*

### 12. ¿Por qué los protocolos financieros deberían integrar RIFT en lugar de construir su propia solución?

Para un protocolo con un solo socio emisor, construir su propio cheque es razonable. El argumento a favor de una capa compartida es que el mismo activo se lee por varios protocolos, cada uno de los cuales mantendría su versión propia del hecho si lo hiciera por su cuenta.
Ese argumento aún no se ha validado con una integración. Ningún protocolo de préstamo ha integrado RIFT. FluidTokens es un candidato llamado — un candidato, no un socio.

*Fuentes: Riesgo y candidatos de adopción*

### 13. ¿Quién determina qué sucedió realmente con un activo físico?

Personas, off-chain: un conjunto nombrado de atestadores fijado en el despliegue, por ejemplo inspectores o encuestadores licenciados. La cadena fija quién puede afirmar, cuántos deben confirmar, cuánto tiempo se puede disputar una afirmación y qué un estado final bloquee. Nunca evalúa el evento mismo.

*Fuentes: Actores*

### 14. ¿Qué sucede si un profesional autorizado comete un error?

Una firma es suficiente para mover el activo a `EN REVISION`, por lo que un informe equivocado detiene las pagos de inmediato. Ese costo es real e intencionado: pausar es barato, resolver no lo es.
Antes de que el error pueda volverse final, un cuórum debe confirmarlo y un período de desafío debe transcurrir, durante el cual un cuórum separado de challengers puede revertirlo. Si nadie la desafia, el error se vuelve final — e `IMPAIRED` es terminal en esta versión. Lo que hace tolerable es la responsabilidad profesional y legal, no la criptografía.

*Fuentes: Ramas de disputa · Hallazgo Abierto F5*

### 15. ¿Qué sucede si múltiples profesionales autorizados se alían?

Entonces el estado grabado está mal y ningún monto de código lo puede evitar. Hay precedente directo para este modo de falla: en marzo de 2025, un mercado Polymarket de US$7M resolvió "sí" sin que tal acuerdo hubiera ocurrido, con los usuarios atribuyendo aproximadamente el 25% del voto decisivo a un titular individual.
Ese precedente es por qué se cerró primero el hallazgo F3: revertir una afirmación confirmada ahora requiere un cuórum de challengers que deliberadamente esté separado del cuórum de miembros que lo confirma, por lo que un grupo no puede decidir y policar la decisión al mismo tiempo. El alineamiento *dentro* el conjunto challenger sigue siendo posible, como con cualquier comité fijado. Lo que lo limita es quién está en cada cuórum y su responsabilidad legal.

*Fuentes: Disposición de F3 y pruebas de regresión · Riesgo de alianza*

### 16. ¿Qué sucede si nadie informa que un activo ha sido dañado?

El activo sigue siendo `ACTIVO` e independientes contratos continúan liberando fondos. RIFT registra la última determinación autorizada; no detecta nada por sí misma y no hay componente de monitoreo.
Una verdadera implementación, por lo tanto, necesita que alguien tenga responsabilidad por inspecciones y un plazo para informar un incidente. Ese es el hueco al que sirve la propuesta de servicio de disponibilidad —y ese servicio es un diseño con un prototipo off-chain, no una red en funcionamiento.

*Fuentes: Propuesto Servicio de Disponibilidad*

### 17. ¿Cómo se seleccionan y mantienen responsables los profesionales autorizados?

Hoy, por quien establece los parámetros del validador: `members`, `threshold`, `challengers` y `challenge_threshold` están fijados cuando el script se compila, y cambiar cualquiera de ellos produce un script diferente. La responsabilidad está destinada a reposar en las licencias profesionales existentes y la responsabilidad civil — por ejemplo, en Argentina, las tasaciones para bancos y juicios ya requieren una arquitecto o ingeniero civil registrado. No hay verificación de credenciales en el protocolo, ningún registro en cadena de atestadores, y no se encontró un producto de seguros de errores y omisiones cubriendo las firmas en línea. Este es un vacío abierto, no un problema resuelto.

*Fuentes: Parámetros · Riesgo de suministro de atestigadores*

### 18. ¿Cómo aborda el RIFT la disponibilidad profesional durante incidentes importantes?

Con un servicio propuesto, no con código. El diseño establece turnos regionales con personal a cargo y en relevo, un plazo para reconocer el incidente, escalada al personal de reserva cuando una oferta se queda sin respuesta, registro explícito de exceso cuando las contrataciones están ocupadas, y créditos de servicio limitados. Existe un planificador determinístico con pruebas de unidad que cubren capacidad, asignación de relevo, límites SLA, incidentes duplicados e ingresos enteros.
No hay roster en cadena, ningún contrato de salario, ninguna red de inspectores funcionando.

*Fuentes: Diseño de servicio propuesto · Prototipo del planificador*

### 19. ¿Puede un solo participante cambiar permanentemente la condición de un activo?

No. Un solo miembro puede abrir una revisión, lo que detiene las operaciones. Para alcanzar el `IMPAIRED` se requieren 20 firmas distintas de miembros en `QuorumConfirm`, y luego debe transcurrir el plazo para los desafíos antes de que alguien pueda finalizar.
El cálculo del cuórum verifica la lista de miembros y cuenta a cada miembro como máximo una vez, independientemente de lo que contenga la lista de firmantes del contrato.

*Fuentes: Invariante 4: no se puede saltar el cuórum*

### 20. ¿Quién puede desafiar una determinación y cómo se mantiene su independencia?

La lista configurada `challengers`, con su propio umbral, intencionalmente disjunta de la cuasilla del atestador. Las ramas de `Dispute` dependen de si la afirmación está confirmada: retirar una propuesta sin confirmar es una acción del cuórum de atestigadores, mientras que revertir un reclamo confirmado requiere el cuórum desafante y solo antes del plazo.
Dos pruebas de regresión lo cubren: un cuórum completo de miembros con cero desafiadores debe fallar sobre un reclamo confirmado, mientras que un único desafiador debajo del umbral también debe fallar. Lo que el validador garantiza es que los dos conjuntos autorizan acciones diferentes. Que las personas detrás de esas claves sean genuinamente no relacionadas es una elección de implementación, no algo sobre lo cual puede comprobarse el código.

*Fuentes: E3 disposición*

### 21. ¿Garantiza RIFT que la evidencia subyacente sea verdadera?

No, y tampoco intenta. El validador verifica solo que la referencia a la evidencia no esté vacía, en propuesta e incluso antes de confirmarla. No verifica su longitud, su formato ni si es una cadena de hash en absoluto — eso es hallazgo F4.
Si los atestigadores proporcionan un contenido conocido de digestión, cualquiera que posea el paquete de evidencia puede recomputar la cadena de hash y compararla con los bytes en la historia del contrato. Esto establece una correspondencia entre las entradas de la referencia y nada más. La precisión de la afirmación es responsabilidad de los atestigadores.

*Fuentes: Referencias de evidencia*

### 22. ¿Cuál papel, si lo hay, juega la inteligencia artificial en el proceso de determinación?

Ninguno en el camino de las decisiones, antes de que cualquier herramienta existiera. El límite escrito establece un ámbito donde las herramientas de IA pueden extraer evidencias de documentos presentados, calcular su cadena de hash y registrar la procedencia, alertar faltantes y contradicciones, e incluso redactar una propuesta limitada. Nunca puede confirmar que ocurrió el evento, firmar ni someter.
El validador no tiene noción alguna de un actor IA en absoluto: el poder radica en una clave presente en `members` o `challengers`, y nada más.

*Fuentes: Matriz de autoridad de herramientas · Principio de diseño*

### 23. ¿Qué ocurre con los fondos depositados cuando un activo se vuelve defectuoso?

En el patrocinado aquí, nadie puede retirarlos. La liberación requiere `ACTIVE`, y `IMPAIRED` es terminal, por lo que el depósito se queda bloqueado indefinidamente. Eso está documentado como una limitación del demostrador, e hay un verdadero segundo depósito bloqueado en preproducción para ilustrarlo.
Un prestamista que adopta RIFT tendrá que escribir sus propios términos de liquidación — reembolso, seguro, venta— y llevar esa ruta a cabo antes de aceptar fondos. RIFT proporciona la condición, no el reembolso.

*Fuentes: Reglas de gasto en custodia · El segundo depósito bloqueado*

### 24. ¿Por qué se suspenden las operaciones financieras mientras un activo está bajo revisión?

Porque la alternativa es pagar durante exactamente la ventana en que la condición del activo está cuestionada. La verificación solo tiene éxito mientras el estado es `Active`, por lo que `UNDER REVIEW` también se niega en igual medida que `IMPAIRED`.
El costo es que una firma autorizada puede detener un pago. La mitigación es que el cuórum de atestigadores puede retirar una propuesta no confirmada. No hay forma de evitar que la misma persona proponga de nuevo inmediatamente — eso es hallazgo R2-2, sin elección de mitigación aún seleccionada.

*Fuentes: Invariante 1 y hallazgo R2-2*

### 25. ¿Qué ocurre si una propiedad dañada se arregla?

Nada automático, y en esta versión nada en absoluto: no se implementa ninguna transición de IMPAIRED. RESOLVED, RECOVERED y DESTROYED_WITH_RESIDUAL_RIGHTS están mencionados en los apuntes de diseño pero no se han llevado a cabo.
Añadir uno es una decisión de gobernanza antes que un problema de codificación: quién puede autorizar una recuperación, a partir de qué evidencia, y con qué periodo de desafío.

*Fuentes: Hallazgo abierto F5*

### 26. ¿Puede un activo dañado volver a estar activo?

No en esta versión. Un activo bajo revisión puede regresar a ACTIVO - el quórum de verificadores puede retirar una propuesta no confirmada, y el quórum desafiante puede revocar una afirmación confirmada antes de su plazo. Una vez finalizado, ninguna rama de gasto acepta IMPAIRED como un estado inicial.

*Fuentes: Máquina de estados*

### 27. ¿Quién decide si un activo debe ser liquidado, compensado o recuperado?

No RIFT. Eso son decisiones del contrato financiero y el acuerdo legal que lo rodea. RIFT responde a una única pregunta: qué estado autorizado registró un quórum y cuándo - y deja lo siguiente para quien escribió los términos.

*Fuentes: Ámbito*

### 28. ¿Previne RIFT las pérdidas financieras?

No. No puede detener la quema de una construcción ni recuperar un préstamo ya liberado. Lo que cambia es la fecha en la que el resultado tiene efecto: una reclamación archivada bloquea operaciones desde el momento en que se autorizó y una determinación confirmada mantiene bloqueadas sin que ningún operador tenga que actuar.

*Fuentes: Lo que esta entrada muestra*

### 29. ¿Qué ocurre con los acuerdos financieros que existían antes de que un activo se vuelva dañado?

No están afectados en cadena. La especificación de custodia lo dice claramente: el consumidor no revoca una transacción ya confirmada antes de una posterior transición de RIFT. En la ejecución grabada, el primer lanzamiento permanece; solo los lanzamientos posteriores son rechazados.

*Fuentes: Ámbito del consumidor*

### 30. ¿Quién paga por RIFT, y por qué?

El solicitante potencial es un lider de riesgo, operaciones o producto de una plataforma de tokenización porque la credibilidad de sus propios tokens es su problema para resolver. Cuatro grupos benefician de lo mismo estado existente - plataformas, prestatarios, verificadores e inversores -, pero solo uno tiene razón para registrar un activo y pagar por él. Confundir "quién se beneficia" con "quien compra" es cómo una propuesta de venta estrecha se convierte en cuatro vagos.
No se ha validado: no hay entrevista al cliente y no se ha realizado ningún test de precios.

*Fuentes: Segmentos de clientes*

### 31. ¿Por qué alguien pagaría por información que está ampliamente disponible en la cadena?

Nadie - y esa no es para lo cual la tarifa está concebida. Nadie paga para consultar el estado de un activo RIFT; cualquier persona puede hacerlo, gratis, exactamente como hace el verificador en esta página.
La tarifa propuesta es para registrar e operar un activo contra el protocolo: ejecutar la relación atestiguador, mantener las evidencias y documentos en orden, llevar el quórum y configuración desafiante, y ser la integración que realmente apunta al contrato del prestamista. La oportunidad comercial está en la capa de servicios alrededor de un protocolo abierto, no en el acceso a la salida del protocolo.

*Fuentes: Objeción respondida*

### 32. ¿Cómo genera RIFT ingresos?

Cinco hipótesis, ninguna valorada ni probada: una tarifa por registro de activos; una tarifa por determinación compartida con los atestiguadores que firmaron; una tarifa de integración para protocolos que se abren en la condición de RIFT del estado; gestión de red de verificadores y atestiguadores; y una suscripción a disponibilidad para turnos regionales administrados por personal.
Las dos primeras son directamente equivalentes a transacciones que ya existen. La tercera requiere la integración de préstamo que todavía no existe.

*Fuentes: Hipótesis de ingresos*

### 33. ¿Cuál sería el costo de incorporar y mantener un activo?

No hay precio validado para la incorporación. Un piloto registraría los honorarios por registro, el tiempo del personal, las tarifas profesionales y el esfuerzo de integración separadamente, en lugar de hacerlo como uno número.
El supuesto ilustrativo de US$2 por activo por mes utilizado en el modelo de negocio es una suposición de servicio recurrente, no una cita: a 1.000 activos da un US$24,000 brutas anualmente, antes de cualquier costo.

*Fuente: Economía ilustrativa*

### 34. ¿A quién dirigiría RIFT su primer cliente objetivo?

Plataforma de tokenización inmobiliaria cuyo portafolio ya es lo suficientemente grande para que la coordinación de inspecciones sea un trabajo cobrado y que tiene al menos una parte inferior que gatearía las operaciones en estado del activo. Sin esa segunda parte, la plataforma puede mantener un registro privado más barato.

*Fuente: Segmentos de mercado*

### 35. ¿Cuál sería el tamaño real del mercado alcanzable?

Pequeño en comparación con el número que generalmente se cita y la corrección se publica en lugar de esconderse. La cifra citada con mayor frecuencia es "US$4T de bienes raíces tokenizadas para 2035", lo que es principalmente deuda tokenizada, no activos reales en cadenas públicas, y es una proyección de 2035.
El número relevante actual es los activos reales del mundo en cadena, excepto monedas estables, alrededor de US$38B (rwa.xyz a través de Coinpaprika, agosto de 2026), de los cuales el bien inmobiliario es un porcentaje de un dígito junto con crédito privado y acciones. El total propio de Cardano es alrededor de US$55M.

*Fuente: Investigación de mercado (PDF) · Tamaño de mercado, honestamente calibrado*

### 36. ¿Cuáles son los costos operativos existentes que RIFT podría reducir?

La hipótesis es la coordinación manual que una plataforma ya paga: persiguiendo informes de inspección, reconciliándolos y notificando a las partes interesadas inferiores activo por activo.
Si ese costo es lo suficientemente grande como para pagar por eso es precisamente lo que un piloto tiene que medir - en contra del proceso de despacho actual de la plataforma, con el tiempo transcurrido desde una decisión firmada hasta la primera verificación enforcable.

*Fuente: Plan de validación*

### 37. ¿Cómo atraería RIFT a su primer profesional verificador?

Poniendo pago por disponibilidad separado del pago por hallazgos. El diseño propuesto paga por estar en espera para mantener un turno de personal y una tarifa de intervención para trabajos completados, manteniendo la misma tarifa, criterios de rendimiento y elegibilidad futura independientemente de si el informe encuentra daños, no encuentra ninguno, es inconcluso o el profesional se retracta debido a un conflicto.
Esa separación es deliberada: el pago nunca debe recompensar una determinación particular. No hay profesionales inscritos.

*Fuente: Dinero y independencia profesional*

### 38. ¿Cómo generarían RIFT ingresos recurrentes?

A través de la tarifa por activo y la suscripción por disponibilidad en lugar de la tarifa por cada determinación, ya que un portafolio saludable produce muy pocas determinaciones. Una suscripción viable debe financiar la cobertura prometida incluso en un mes con cero incidentes - uno de los economics que el piloto está diseñado para probar.

*Fuente: Suscripción por disponibilidad del verificador*

### 39. ¿Qué impide que una plataforma estable de tokenización repita RIFT?

Nada técnico, y el protocolo está bajo la licencia Apache-2.0, así que pueden. La defensabilidad, si es alguna, radica en el nivel operativo: relaciones con verificadores, verificaciones de credenciales y conflictos, registros de despacho y la integración que un contrato de préstamo realmente apunta a.
Esa es una hipótesis de moat operacional, no una demostrada.

*Fuente: De demo a producto*

### 40. ¿Se ha validado la demanda del cliente o su disposición de pago?

No, y el modelo de negocio comienza al decirlo así. El tamañeo del mercado, competencia directa y figuras de peso legal *han sido* verificados contra un número fechado y fuente. La demanda y los precios no se han probado con nadie.

*Fuente: Estado del modelo de negocio*

### 41. ¿Un determinación en cadena tiene fuerza legal?

Por sí misma, no. Ninguno de los territorios consultados —Arizona, Tennessee, Wyoming, Suiza, Singapur— otorga a una determinación realizada por un tercero un peso legal propio. Lo que reconocen es una firma digital asegurada por blockchain como firma electrónica y que un término de contrato no pierde validez si está en un contrato inteligente.
En Argentina, una firma de clave Cardano es una firma electrónica según Ley 25.506, no una digital (que requiere un certificador licenciado). El peso legal entonces tiene que venir de un contrato que nombre el estado RIFT como disparador, no del bloque.

*Fuentes: Reconocimiento legal · Investigación de mercado (PDF)*

### 42. ¿Cómo interactuaría RIFT con los registros catastrales y de propiedad?

No lo hace, en la actualidad. La consulta de registros catastrales o de propiedad está explícitamente fuera del contrato. Un registro podría ser uno de los documentos a los que se compromete una referencia de evidencia, pero integrarse con un registro como autoridad es trabajo no explorado.

*Fuentes: Intencionadamente fuera de Cardano*

### 43. ¿Quién es responsable de una determinación incorrecta?

Los firmantes que la aprobaron, bajo cualquiera el régimen de responsabilidad profesional que les aplique. El contrato registra cuáles fueron las claves que firmaron y cuando, lo cual hace que la pregunta sea respondible; no asigna ninguna responsabilidad en sí.
No se encontró ningún producto de seguro contra errores y omisiones que cubra las firmas en cadena. La asignación de responsabilidades está listada como parte del marco legal que un producto requeriría, y no está resuelto.

*Fuentes: Suministro de firmantes y responsabilidad*

### 44. ¿Cómo protege RIFT la evidencia sensible e información personal?

Al mantenerla fuera de la cadena. Solo se registra una referencia de evidencia; el informe de inspección, fotos y declaraciones permanecen en el sistema que el operador utiliza. El servicio propuesto para disponibilidad mantiene los nombres, detalles de contacto y direcciones en registros accesibles controlados.
Lo que la cadena publica es qué claves firmaron y cuándo. Eso es pseudesimónimo, no anónimo, y un despliegue debería tratarlo como público.

*Fuentes: Referencias de evidencia · Registros de envío*

### 45. ¿Puede funcionar RIFT en diferentes jurisdicciones legales?

El protocolo es neutral en relación con las jurisdicciones: sabe claves, umbrales y fechas. Todo lo que le da significado no es —quién cuenta como profesional licenciado, su responsabilidad y si un contrato que nombra el estado como disparador es ejecutable. Cada despliegue necesitaría esas respuestas localmente.

*Fuentes: Reconocimiento legal*

### 46. ¿Cómo integraría RIFT con los procesos existentes de seguro e inspección?

No implementado. El precedente más cercano para la forma sería el seguro paramétrico, donde un dato acordado desencadena una consecuencia off-chain preacordada.
Un mecanismo concreto digno de validación con un abogado: el firmante firma el informe de inspección con una verdadera firma digital desde un certificador licenciado y la referencia de evidencia se compromete con dicho documento firmado —entonces la firma Cardano prueba autorización en-proceso mientras que el documento lleva el peso legal.

*Fuentes: Mecanismo propuesto*

### 47. ¿Qué se ha demostrado realmente en preprod de Cardano?

Una instancia, `RIFT-HOUSE-DEMO`, completó el ciclo completo de vida el 2026-12-11: registro, depósito en letargo, aceptación del liberación mientras estaba `ACTIVO`, propuesta de atestación, confirmación de cuórum, finalización a `IMPAIRED`, un segundo depósito en letargo y un intento de liberación rechazado por el validador durante la evaluación.
Una segunda instancia, `RIFT-HOUSE-001`, alcanzó confirmada `UNDER REVIEW` y no fue llevada a cabo. Cada transacción confirmada está vinculada, etapa por etapa, en la página de resumen.

*Fuentes: Evidencia de ejecución · Ciclo de vida registrado, especificación §8.4*

### 48. ¿Se puede verificar independientemente los resultados de RIFT?

Sí, con una clave preprod y sin billetera. Una segunda implementación para verificar el estado —`scripts/verify-preprod.mjs`, y la página de verificador en este sitio— decodifica la CBOR en cadena a mano e importa nada del library off-chain de RIFT o de MeshJS.
Se construyó precisamente para que un revisor no tenga que confiar en el informe de estado propio de esta cadena.

*Fuentes: Abrir el verificador · Equivalente de línea de comandos*

### 49. ¿Exactamente qué verifica el verificador independiente?

Que una unidad de activo está presente en una dirección de script específica, y que su dato inline se decodifica en: ID de activo, estado, referencia de evidencia, estado solicitado, bandera confirmada y fecha límite del reto. Opcionalmente, consulta las cifras de transacción y informa cada uno sobre su bloque, ranura y estado de `valid_contract`.
Depende del proveedor que suministre para su vista del libreta. No establece nada sobre la condición física de ningún activo, y no repite la historia completa de las transiciones.

*Fuentes: Abra el verificador*

### 50. Se ha demostrado la firma de múltiples partes con participantes independientes?

No. El validador aplica M-of-N, pero todos los registros preprod realizados fueron firmados por una sola billetera y el fixture local asigna su única clave tanto roles.
Reunir varias firmas en una sola transacción no está construido. Es el primer artículo de la lista de validación.

*Fuentes: Quejas sobre la prueba · Pasos siguientes*

### 51. ¿Cómo RIFT distingue una transacción presentada de una transacción confirmada?

De forma deliberada y visible, ya que el proyecto cometió este error una vez. Durante la ejecución preprod, la interfaz del frontend informó un ordenamiento de cuórum como "enviada" que nunca llegó a un bloque — el propio caché UTxO de Lace se retrasó — y no está presente en la cadena. No es parte de esa instancia real de historia, y el informe lo menciona.
La demostración ahora muestra cada fase de la transacción separadamente: Enviada cuando la billetera la ha enviado, Confirmada solo después de que el proveedor la reporta en un bloque, y Desconocida si tres minutos pasan sin eso — nunca "confirmada" por decirlo la aplicación.

*Fuentes: La transacción perdida, espec. §8.4*

### 52. ¿Se pueden reproducir los resultados demostrados a partir del código fuente publicado?

Para `RIFT-HOUSE-DEMO`, el ciclo de vida se puede reproducir al desplegar una instancia nueva desde el código fuente publicado; las transacciones históricas obviamente no se pueden recrear.
`RIFT-HOUSE-001` *no* es reproducible a partir del actual `HEAD`: la larga servidor dev que lo registró tenía un build de validador predicho al fijar F2, por lo que un build actual deriva un hash de script diferente. Eso fue confirmado por tres derivaciones independientes y se publicó como hallazgo en lugar de ocultarse.

*Fuentes: Hallazgo de despliegue, espec. §8.5 · Manifiesto de despliegue*

### 53. ¿Qué componentes están cubiertos por las pruebas automatizadas?

El reporte local del verificador muestra 30/30 Aiken en las comprobaciones on-chain — la máquina de estado de activo y el consumidor de acogida, incluyendo los límites de fecha, éxito y fracaso en la redención, dos rechazos para drenar lovelace y rechazo de evidencia vacía — y 13/13 pruebas off-chain offline (cinco tests de contrato, ocho tests del planificador de disponibilidad).
Un test Yaci cubre el ciclo de vida en la red con un registro, liberación durante que está activo, rechazar bajo revisión, confirmar, esperar, finalizar y rechazar mientras está perjudicado. Los builds CI y las pruebas cubren componentes de contrato y construyen la interfaz del frontend.

*Fuentes: Pruebas · Flujo de trabajo CI*

### 54. ¿Qué queda fuera del alcance del conjunto de pruebas automatizado?

El test de ciclo de vida en la red no se ejecuta en CI, y sin `yaci-devkit` instalado, `just test-integration` ejecuta un chequeo de humo y pasa — así que un check verde en dicha máquina *no* significa que fluyó end-to-end. Use `CARDANO_INIT_REQUIRE_DEVNET=1 just test-integration` para requerir una red dev.
Los umbrales de firmante múltiple están cubiertos solo por tests unitarios on-chain con firmantes fabricados. Un desacuerdo confirmado en un bloque, ordenamiento tardío de desacuerdo, propuestas repetidas, fechas lejanas de reto, recompensas de estake y ordenación de transacciones concurrentes no tienen evidencia de versión actual.

*Fuentes: Quejas sobre la evidencia · Verificación fechada*

### 55. ¿Se ha auditado RIFT independientemente?

No se ha realizado una auditoría externa. Se realizaron dos rondas internas de red equipo y se publicaron con sus hallazgos, disposiciones y lo que aún está abierto.
Dos de los hallazgos se convirtieron en regresiones que fallaron antes de la corrección y pasaron después de ella, más no simplemente asumida como corregida: R2-1 (un continuación podría drenar lovelace mientras mantiene el NFT de estado) y R2-3 (una cifra vacía de evidencia podría alcanzar confirmación). Un revisor externo también mencionó F6, que se confirma al leer el validador pero aún no está ejercitado por un test.

*Fuentes: Red equipo*

### 56. ¿Cuáles son las limitaciones técnicas actuales?

Publicadas en su totalidad en la sección 8 de la especificación. Las principales:
Fuera de eso, hay un activo por despliegue, una cuórum-demo con firmante único y ningún contrato real detrás de la puerta de operación financiera.

*Fuentes: Limitaciones conocidas y hallazgos abiertos*

### 57. ¿Cómo manejaría RIFT miles de activos tokenizados?

No con el modelo actual de implementación. Un activo por despliegue: el quorum está atado como parámetros de validador, así que cada activo es su propio script con su propia ID de política y dirección.
Se necesita un producto con muchos activos bajo configuraciones de cuórum compartidas y actualizables — leído de un contrato de configuración en lugar de compilado. Eso se llama trabajo requerido, no algo ya diseñado.

*Fuentes: De demo a producto*

### 58. ¿Cómo manejaría RIFT incidentes simultáneos que afectan varios bienes?

En cadena no es la parte difícil: cada activo es una UTxO independiente, así que las transiciones concurrentes no se enfrentan entre sí.
La parte difícil está fuera de la cadena — tener suficientes personas calificadas para responder. El diseño de disponibilidad está diseñado precisamente para ese caso: profesionales de alivio, registros explícitos de excedente cuando los espacios contratados están ocupados y un evento regional que tome en línea juntos.

*Fuentes: Ejes de aceptación*

### 59. ¿Cómo puede aumentar la capacidad profesional junto con el registro de activos?

Sólo estafando, lo cual es un problema comercial más que un protocolo. El modelo propuesto vende turnos regionales personalizados con una declaración máxima de inspecciones concurrentes, así que la capacidad está explícita y el excedente se registra en lugar de absorberse silenciosamente — una ronda de alivio no puede venderse como un espacio garantizado adicional.
¿Se pueden financiar los pagos de espera en meses tranquilos es uno de los economías abiertas.

*Fuentes: Capacidad y excedente*

### 60. ¿Qué pasa cuando el protocolo necesita ser actualizado?

Un validador modificado produce una nueva cadena hash, un nuevo ID de política y una nueva dirección del script — y NO retira la antigua. Las instancias registradas previamente mantienen las reglas de su política original.
Los consumidores deben pinchar entonces la unidad completa de activo nativo, y una implementación necesita una decisión explícita de corte nombrando la unidad autoritativa antes de abrir una instancia sucesora. La especificación detalla ese procedimiento paso a paso.

*Fuentes: Corte del consumidor*

### 61. ¿Qué se requiere antes de un despliegue en mainnet?

Al menos: firma multilatente; una decisión explícita sobre cada hallazgo abierto, especialmente el estado IMPAIRED terminal y el ciclo de propuesta repetida; un horizonte límite para el reto; una política y comportamiento comprobado bajo competencia de transacciones; marco legal para la responsabilidad del verificador; y auditoría externa de seguridad.
Ninguna de estas cosas se ha hecho. Nada aquí debería estar desplegado en mainnet en su estado actual.

*Fuentes: Hallazgos abiertos · De demo a producto*

### 62. ¿Qué sería el primer piloto comercial?

Una plataforma, un equipo de inspección y un consumidor descendente. Mida el tiempo transcurrido desde una determinación firmada hasta la primera decisión de aplicación verificable, comparándolo con el proceso manual, y pida al comprador que valore la diferencia.
A su lado, realice el prototipo de disponibilidad contra un roster real y registe las reconocimientos en tiempo, excedente, sustituciones, cobertura perdida y gasto total contra el actual proceso de envío de la plataforma.

*Fuentes: Plan de validación · Críticas de aceptación del piloto*

### 63. ¿Qué son los siguientes hitos de desarrollo?

Construya la firma multilatente para que un verdadero quorum pueda demostrarse. Integrese con un contrato de préstamo o garantía en preproducción — FluidTokens es el candidato más realista nombrado. Hable con plataformas de tokenización e inspectores para probar las hipótesis de tarifa antes de establecer cualquier precio. Y valide el mecanismo de evidencia de firma digital con un abogado antes de confiar en él en ninguna parte real.

*Fuentes: Pasos siguientes para validar*

### 64. Si RIFT desapareciera mañana, ¿se mantendrían independientemente los activos, sus estados registrados y las restricciones financieras accesibles y aplicables?

Accesible, sí. Enforceable, donde un contrato de consumidor ya está desplegado.
Las NFT de activo, su dato y el historial completo de transacciones viven en Cardano y son legibles por cualquiera con una clave proveedora y el codificador publicado. Ningún servicio RIFT se encuentra en ese camino — el verificador no comparte ningún código con la aplicación precisamente porque esto es cierto. Un consumidor ya desplegado como custodia continúa ejecutando su regla, porque el cheque vive en su propio validador, no en un servidor RIFT.
Lo que detiene todo lo fuera de la cadena: nuevas determinaciones, porque no habrá nadie coordinando verificadores; nuevos registros y el capa del servicio que el modelo empresarial realmente es sobre. El protocolo está en Apache-2.0, así que alguien más podría recogerlo.

*Fuentes: Verificador independiente · Equivalente de línea de comandos · Apache-2.0*
