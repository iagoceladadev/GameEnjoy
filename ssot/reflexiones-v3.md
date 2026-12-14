---
title: "La Biblia del Prompt"
proyecto: "Soporte Aula TIC (UF1844)"
modulo: "IFCD0210"
rama: "main"
tipo: "metodologia"
fecha: "2026-10-30"
actualizado: "2026-11-30"
estado: "activo"
tags:
  - metodologia
  - prompts
  - flujo-trabajo
---

# La Biblia del Prompt

> ¿Puedes crear un prompt efectivo sin dudar ni sentir escalofríos?  
> Sí, aunque todavía no lo sepas.

Un prompt es efectivo cuando el agente entiende el problema sin ambigüedad, trabaja desde roles justificados y entrega una propuesta que puedes comprobar con criterios de aceptación. Si dudas antes de escribir, es que falta alguna de estas piezas. Este método las va completando en orden.

---

## Glosario mínimo

Antes de empezar, conviene hablar el mismo idioma:

| Término | Significado |
| :--- | :--- |
| **Modelo** | El LLM (Claude, GPT, DeepSeek…). Determina qué puede leer: texto, imágenes, audio… |
| **Harness** | El programa que envuelve al modelo y le da herramientas (Claude Code, Cursor, Antigravity…). |
| **Agente** | El modelo y el harness trabajando juntos sobre tu proyecto. |
| **Contexto** | Toda la información que tiene el agente cuando responde. |
| **Rol** | El punto de vista experto que le pides al agente que adopte. |

> El **agente** aporta razonamiento y criterio; el **harness** le proporciona las herramientas —lectura y escritura de archivos, terminal, linters, pruebas— y las reglas del entorno. Ninguno de los dos adivina.

---

## Por qué falla el primer prompt

Al enfrentarte a un encargo nuevo, la parálisis suele tener dos causas distintas:

1. **Incertidumbre de dominio y tecnología**
   - Desconocimiento de las reglas de negocio: qué reglas rigen el problema, quién decide y qué se considera un resultado válido.
   - Duda sobre qué lenguaje, librería, arquitectura o herramienta conviene usar.

2. **Incertidumbre sobre el requerimiento**
   - ¿Qué problema se quiere resolver realmente?
   - ¿Cuál es el alcance (qué entra y qué queda fuera)?
   - ¿Cómo sabrás que está terminado?

| Obstáculo | Pasos que lo resuelven |
| :--- | :--- |
| No conozco el negocio | 1 y 2 |
| No conozco la tecnología | 2 y 3 |
| No entiendo el requerimiento | 2 |

---

## El método de un vistazo

El método avanza en ocho pasos con dos pausas de revisión (pasos 4 y 8). Crea una carpeta por tarea; cada paso genera su archivo:

| Paso | Qué haces | Archivo |
| :--- | :--- | :--- |
| 1 | Preparas el requerimiento y el contexto | `01-requerimiento.md` |
| 2 | Pides un análisis | `02-analisis.md` |
| 3 | Pides roles y su justificación | `03-roles.md` |
| **4** | **Pausa: otro agente audita los roles** | `04-auditoria.md` |
| 5 | El agente asume los roles | `05-asignacion-roles.md` |
| 6 | Pides un plan de solución | `06-plan.md` |
| 7 | Implementas y verificas | `07-verificacion.md` |
| **8** | **Pausa: retrospectiva** | `08-retrospectiva.md` |

Las fuentes van siempre en `fuentes.md`, sin número de paso: se van completando a lo largo de todo el proceso cada vez que el agente cite una referencia.

```mermaid
flowchart TD
    A["Paso 1: requerimiento y contexto"] --> B["Paso 2: análisis con preguntas"]
    B --> C["Paso 3: roles y justificación"]
    C --> D{"Paso 4 (pausa): ¿auditoría favorable?"}
    D -->|"No (máx. 3 rondas)"| C
    D -->|"Sí"| E["Paso 5: asumir roles"]
    E --> F["Paso 6: plan de solución"]
    F --> G["Paso 7: implementar y verificar"]
    G --> H["Paso 8 (pausa): retrospectiva"]
    H -.-> A
```

---

## Paso 1. Requerimiento y Contexto

Proporciona al agente la información disponible y declara explícitamente lo que no sabes. Una incógnita declarada se investiga; una incógnita omitida se rellena por invención.

### 1.1. Requerimiento

Entrega los materiales en un formato que el modelo pueda interpretar:

- **Texto:** Markdown (`.md`) o texto plano (`.txt`). Es lo más fiable y portable.
- **Imagen, audio o vídeo:** solo si el modelo los admite. Compruébalo en su documentación (cambia entre versiones). Si no los admite, conviértelos a texto.
- **Ejemplos:** incluye casos de uso, entradas y salidas esperadas, o referencias de comportamiento.

El requerimiento debe responder, en la medida de lo posible, a:

- ¿Qué problema se quiere resolver y para quién?
- ¿Cuál es el resultado esperado?
- ¿Qué queda explícitamente fuera de alcance?
- ¿Cuáles son los entregables (archivos, resultados…)?
- ¿Qué restricciones existen: plazos, librerías, navegadores, seguridad, normativa?
- ¿Cuáles son los criterios de aceptación? ¿Cómo sabrás que está terminado?

> [!TIP]
> **La tecnología es una salida del análisis, no una condición de entrada.**  
> Si no conoces la pila tecnológica adecuada, indícalo explícitamente para que el agente la recomiende y justifique en el paso 2, en lugar de que tú asumas una por defecto.

> [!CAUTION]
> No pegues en el prompt contraseñas, claves de API ni datos personales.

### 1.2. Contexto del problema y del sistema

Aclara si es un caso aislado o una pieza de un sistema existente.

- Si es parte de un sistema, describe su objetivo general, sus componentes relevantes y el papel del problema que quieres resolver.
- Si ya hay código, indica las tecnologías, la estructura de carpetas, las convenciones, los archivos relevantes y lo que **no se puede tocar**.
- Si el agente tiene acceso al proyecto, pídele que lo explore y te lo resuma, y corrige lo que no sea correcto.

> Si no sabes cómo encaja el problema en el sistema, pide al agente que analice la arquitectura disponible, explicite sus supuestos y formule las preguntas necesarias antes de proponer cualquier solución.

### 1.3. Tu nivel y el nivel de solución que esperas

Ambas dimensiones son independientes: un desarrollador intermedio puede necesitar una solución avanzada, o un senior puede querer un prototipo rápido.

| Tu nivel | Nivel de solución |
| :--- | :--- |
| Principiante / *junior* | **Básico:** funciona en el caso normal; código sencillo y comentado |
| Intermedio / *middle* | **Intermedio:** además valida entradas, gestiona errores y organiza el código en funciones |
| Avanzado / *senior* | **Avanzado:** además incluye pruebas automatizadas, accesibilidad, rendimiento y seguridad |

### 1.4. Restricciones y directivas de trabajo

Especifica los límites que la solución no puede cruzar:

- Librerías o patrones **prohibidos**.
- Archivos o módulos que **no deben modificarse**.
- Límites de compatibilidad, licencia o normativa.

Incluye siempre estas dos instrucciones en el prompt:

> *«Si te falta información crítica o encuentras una ambigüedad técnica, formula preguntas clarificadoras antes de decidir por tu cuenta.»*

> *«Etiqueta cada afirmación del análisis como **hecho** (procede del contexto entregado), **inferencia** (se deduce de él) o **supuesto** (pendiente de validación).»*

---

## Paso 2. Análisis antes de implementar

Pide al agente que analice todo lo del paso 1 y que, **antes de proponer ninguna solución, formule las preguntas que necesite**. Respóndelas. Guarda el análisis y tus respuestas en `02-analisis.md`.

El análisis debe incluir:

- Requisitos funcionales y no funcionales.
- Alcance y elementos excluidos.
- Restricciones, dependencias y riesgos.
- Preguntas abiertas y decisiones que requieren confirmación.
- Alternativas viables, con ventajas e inconvenientes.
- Tecnologías recomendadas, justificadas por los requisitos.
- Criterios de aceptación comprobables.

Si el agente cita fuentes, anótalas en `fuentes.md`.

---

## Paso 3. Roles y Justificación

Un rol es un punto de vista experto desde el que el agente revisará el trabajo. Por ejemplo, para una página con formulario: desarrollador front-end, especialista en accesibilidad y tester.

Para cada rol propuesto, documenta:

| Campo | Descripción |
| :--- | :--- |
| **Quién es** | El rol y su especialidad |
| **Qué sabe** | El dominio o tecnología que domina |
| **Responsabilidad** | Qué cubre en este encargo concreto |
| **Límites** | Lo que no debe inventar ni decidir por su cuenta |
| **Entregable** | Qué produce de forma verificable |
| **Justificación** | Qué riesgo o requisito cubre que ningún otro rol cubre |

> Un rol que no cubre nada que los demás no cubran ya se elimina: la lista no es un adorno.

Pide también las fuentes en las que se basa cada rol e inclúyelas en `fuentes.md`. **Abre cada enlace** antes de darlo por bueno; los agentes a veces inventan URLs o citan mal:

| Fuente (URL) | Qué se usó de ella | Paso | ¿Comprobada? |
| :--- | :--- | :--- | :--- |
| `https://...` | Descripción breve | 3 | Sí / No existe / No dice eso |

---

## Paso 4. Pausa: Auditoría Cruzada de Roles

Para y deja que un segundo agente revise. Usa un modelo distinto o, como mínimo, una sesión nueva sin el historial anterior, para que no herede los sesgos del primero. Pásale `03-roles.md`, `fuentes.md` y esta lista:

- [ ] Cada rol tiene una justificación clara.
- [ ] Los roles cubren el dominio y la tecnología necesarios.
- [ ] No falta ningún rol importante.
- [ ] No sobra ningún rol.
- [ ] Ningún rol contradice a otro.
- [ ] El nivel de los roles encaja con el nivel de solución esperado.
- [ ] Las fuentes existen y dicen lo que se les atribuye.

La auditoría es favorable cuando se cumplen todos los puntos. Guárdala en `04-auditoria.md`. Si no es favorable, retroalimenta al primer agente y vuelve al paso 3. **Como máximo, tres rondas**; si no hay acuerdo, decides tú y anotas el motivo en `04-auditoria.md`.

> [!NOTE]
> El alcance de la auditoría cruzada no se limita a los roles. Puede y debe aplicarse también al análisis (paso 2), al plan técnico (paso 6) y, si corresponde, al código o resultado entregado (paso 7).

---

## Paso 5. Activación de los Roles

Aprobar una lista de roles no cambia el comportamiento del agente. Actívalos explícitamente. Pide al agente que adopte los roles validados y que indique, para cada uno, qué revisará en el plan y en el código:

> *«Asume los roles de `03-roles.md`, respetando sus límites. Para cada uno, di qué revisará en el plan y en el código.»*

Al activar cada rol:

1. **Instrucción de persona (*System Prompt*):** formula el rol con su criterio de trabajo. Ejemplo: *«Actúa como arquitecto de software orientado a mantenibilidad; cada decisión debe indicar su coste de cambio.»*
2. **Criterio de evaluación:** asigna a cada rol aquello que debe vigilar: seguridad, accesibilidad, rendimiento, legibilidad o coste.
3. **Entregable verificable:** un rol solo cuenta como asumido si produce su entregable. Declararlo no basta.
4. **Resolución de conflictos:** si dos roles entran en tensión (por ejemplo, rendimiento frente a legibilidad), resuelve con los criterios de aceptación del plan, no por preferencia personal.

Guarda la respuesta en `05-asignacion-roles.md` para reutilizarla entre sesiones.

---

## Paso 6. Plan de Solución

Pide el plan desde los roles asumidos. El agente debe entregarlo **antes de escribir código**. El plan debe incluir:

- **Propuesta y justificación:** qué se va a construir y por qué de esa manera, con el aporte de cada rol.
- **Arquitectura de software argumentada:** qué estilo o patrón arquitectónico se propone (por capas, MVC, hexagonal, modular, etc.) y por qué encaja con los requisitos, restricciones, mantenibilidad y coste de cambio frente a alternativas descartadas.
- **Tareas ordenadas por dependencia:** bloques pequeños, modulares e independientes. Evita los mega-prompts monolíticos que sobrecargan el contexto y multiplican los errores.
- **Diseño técnico:** componentes, interfaces, contratos de datos e integraciones afectadas.
- **Diagramas** (Mermaid, en el propio `.md`): flujo, secuencia, clases, procesos o casos de uso.
- **Criterios de aceptación** (*Definition of Done*): condiciones verificables que definen cuándo la solución está terminada.
- **Estrategia y lista propuesta de pruebas:** unitarias, de integración, de aceptación, de seguridad, de rendimiento y **adversariales** (mutación indebida de invariantes, fallos transitorios de E/S o red con recuperación/rollback, y validación estricta de estándares), dejando la lista propuesta para confirmación del usuario antes de implementarla.
- **Riesgos, mitigaciones y plan de reversión** cuando el cambio sea difícil de deshacer.

Revisa el plan antes de aprobarlo. Si el plan cita fuentes, añádelas a `fuentes.md` y compruébalas. Guárdalo en `06-plan.md`.

> [!IMPORTANT]
> **Punto de control: Aprobación humana (*Human-in-the-Loop*).**  
> Ninguna implementación empieza sin que hayas leído, comprendido y aprobado el plan. La aprobación queda registrada en `06-plan.md`.

---

## Paso 7. Implementación y Verificación

Avanza paso a paso siguiendo el orden de dependencias del plan:

- Cada rol revisa los cambios que le corresponden según `05-asignacion-roles.md`.
- **Confirmación previa de pruebas:** antes de escribir o ejecutar los tests, presenta al usuario la lista concreta de pruebas propuestas (qué verifica cada caso y en qué condiciones de aislamiento) y **espera su confirmación explícita** antes de realizarlos.
- Prueba y valida cada bloque antes de avanzar al siguiente.
- Exige un formato de entrega claro: código modular, bien documentado, entregado completo o como parche diff focalizado.
- Registra en `07-verificacion.md` cada criterio de aceptación y si se cumple, con evidencia verificable.
- Documenta las decisiones que se aparten del plan original y su justificación.

### Verificación más allá del camino feliz (*happy path*)

Que las pruebas unitarias propias pasen y la aplicación funcione visualmente en el navegador **no basta** cuando la evaluación o producción exige rigor estricto:

- **Encapsulación e invariantes bajo uso adversarial:** comprueba que los repositorios/servicios no devuelven referencias internas mutables y que nadie puede alterar atributos validados sin pasar por las reglas de dominio.
- **Resiliencia y consistencia ante fallos transitorios:** simula errores de E/S o red (por ejemplo, fallo de escritura en disco) y verifica dos cosas: que la operación fallida no deja memoria y almacenamiento desincronizados (*rollback*) y que las colas de promesas o reintentos se recuperan en peticiones posteriores.
- **Validadores formales estrictos:** los navegadores toleran errores de sintaxis (como espacios sin codificar en un `data:` URI); pasa siempre validadores formales del estándar correspondiente (HTML5, CSS, JSON Schema, linters) además de la prueba visual.

### Si algo falla durante la implementación

1. **Evidencia completa:** proporciona el mensaje de error exacto, la traza (*stack trace*), el resultado obtenido y el resultado esperado. Evita frases vagas como *«no funciona»*.
2. **Análisis de causa raíz:** pide al agente que diagnostique el origen real del fallo antes de emitir código, para evitar parches superficiales.
3. **Corrección sin regresiones:** aplica la solución comprobando que el cambio no rompa partes ya validadas.

### Situaciones frecuentes

| Situación | Qué hacer |
| :--- | :--- |
| Los roles son vagos («experto en programación») | Pide que concrete qué tareas haría cada rol en este proyecto. |
| No hay fuentes o no se pueden comprobar | Pide al agente que lo declare explícitamente y anótalo en `fuentes.md`. No aceptes URLs que no hayas abierto. |
| El requerimiento cambia durante la implementación | Actualiza `01-requerimiento.md` y repite desde el paso 2. |
| La auditoría no es favorable tras tres rondas | Decides tú y anotas el motivo en `04-auditoria.md`. |

---

## Paso 8. Pausa: Retrospectiva

Para y revisa tú. ¿Qué faltaba en el prompt inicial? ¿Qué preguntas del agente podrías haber respondido de antemano? ¿Qué mejorarías del proceso?

Anótalo en `08-retrospectiva.md`: tu próximo prompt empieza ahí.

---

## Qué no hacer

- Pedir la solución sin contexto («hazme una web»).
- Pedirlo todo en un solo mensaje (análisis, roles y código a la vez): te saltas la auditoría y tus propias revisiones.
- Aceptar roles sin justificación o fuentes que no has abierto.
- Adjuntar imágenes o audio a un modelo que no los admite.
- Dar por válida una auditoría sin argumentos: una aprobación sin razonamiento no cierra el bucle.
- Confiar solo en pruebas de «camino feliz» o en la tolerancia del navegador: los validadores formales y las pruebas adversariales (mutación de estado, fallos transitorios de E/S) detectan fallos invisibles en el uso normal.

---

## Plantilla de Prompt (Pasos 1 y 2)

Copia, rellena y ajusta según tu caso:

```text
## Requerimiento
[Qué hay que construir o resolver]

## Criterios de aceptación
- [Cómo sabré que está terminado]

## Fuera de alcance
- [Lo que no hay que hacer]

## Entregables
- [Qué archivos o resultados espero]

## Contexto
- Sistema: [caso aislado / parte de un sistema: descríbelo]
- Tecnologías: [p. ej., HTML, CSS y JavaScript sin librerías]
- Restricciones: [plazos, navegadores, librerías prohibidas, etc.]

## Sobre mí
Mi nivel es [principiante / intermedio / avanzado].

## Nivel de solución
[Básico / intermedio / avanzado]

## Formato de respuesta
[Breve / detallada]. [Explica cada decisión / solo lo esencial].

## Qué te pido ahora
Analiza el requerimiento. Antes de proponer ninguna solución, hazme las
preguntas que necesites para entenderlo bien. Etiqueta cada afirmación
como hecho, inferencia o supuesto.
```

### Ejemplo completo

```text
## Requerimiento
Una lista de tareas en una sola página: un campo de texto, un botón
«Añadir» y la lista de tareas. Cada tarea tiene un botón «Borrar».

## Criterios de aceptación
- Al pulsar «Añadir» la tarea aparece al final de la lista.
- No se añaden tareas vacías ni tareas que solo tengan espacios.
- «Borrar» elimina solo esa tarea.

## Fuera de alcance
- Guardar las tareas al recargar la página.

## Entregables
- index.html, estilos.css y app.js.

## Contexto
- Sistema: caso aislado, ejercicio del curso.
- Tecnologías: HTML, CSS y JavaScript sin librerías. Tengo que practicar
  getElementById, createElement y appendChild.
- Restricciones: ninguna.

## Sobre mí
Mi nivel es principiante.

## Nivel de solución
Básico.

## Formato de respuesta
Breve. Explica cada decisión con palabras sencillas.

## Qué te pido ahora
Analiza el requerimiento. Antes de proponer ninguna solución, hazme las
preguntas que necesites para entenderlo bien.
```

#### El mismo ejemplo en cada nivel de solución

| Nivel | Qué cambia en el prompt |
| :--- | :--- |
| **Básico** | Lo que aparece arriba. |
| **Intermedio** | Añade a los criterios: no se aceptan tareas que solo tengan espacios, se muestra un mensaje si el campo está vacío y el código se separa en funciones (`crearTarea`, `borrarTarea`). |
| **Avanzado** | Añade también: pruebas automatizadas de añadir y borrar, se puede añadir con la tecla Enter y cada botón «Borrar» indica qué tarea borra a los lectores de pantalla. |

---

## Lista de Comprobación Final

Antes de dar por cerrado el encargo:

- [ ] El problema, los usuarios y el resultado esperado están definidos.
- [ ] El alcance, las restricciones y las exclusiones son explícitos.
- [ ] Las preguntas abiertas y los supuestos están registrados y validados o aceptados conscientemente.
- [ ] Cada afirmación del análisis está etiquetada como hecho, inferencia o supuesto.
- [ ] Los roles tienen responsabilidad, entregable y justificación. No hay roles redundantes.
- [ ] Las fuentes han sido abiertas y comprobadas.
- [ ] La auditoría fue favorable con argumentos y dejó constancia de los riesgos abiertos.
- [ ] El plan incluye arquitectura de software argumentada, criterios de aceptación, estrategia de pruebas y gestión de riesgos.
- [ ] El plan fue aprobado antes de iniciar la implementación.
- [ ] La implementación se ejecutó de forma incremental y los desvíos están documentados.
- [ ] La lista de pruebas fue propuesta y confirmada por el usuario antes de implementar y ejecutar los tests.
- [ ] Las pruebas se ejecutaron y sus resultados están documentados en `07-verificacion.md`.
- [ ] Las pruebas cubren casos adversariales (invariantes/encapsulación y recuperación tras fallos transitorios de E/S o red), no solo el camino feliz.
- [ ] Las salidas generadas (HTML5, CSS, JSON, etc.) han pasado validadores formales estrictos, no solo comprobación visual.
- [ ] La retrospectiva está registrada en `08-retrospectiva.md`.

---

> Repite el ciclo hasta que la auditoría sea favorable y el resultado cumpla los criterios de aceptación.  
> En ese momento dejas de dudar: ya sabes crear un prompt efectivo.

