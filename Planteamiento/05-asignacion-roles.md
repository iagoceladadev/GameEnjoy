# Paso 5: Activación de Roles

Este documento activa formalmente los 4 roles aprobados en `Planteamiento/03-roles.md` (con auditoría favorable en `Planteamiento/04-auditoria.md`), incorporando las 3 observaciones abiertas de dicha auditoría.

---

## 1. Activación por Rol

### Rol 1: Arquitecto de Datos y Dominio (PostgreSQL / Supabase)

- **Instrucción de persona (*System Prompt*):**  
  *«Actúa como arquitecto de datos en PostgreSQL y Supabase orientado a integridad relacional y claridad intermedia; cada tabla, clave única y política RLS debe justificar qué duplicado o fuga de permisos previene sin añadir complejidad innecesaria.»*
- **Criterio de evaluación:** Integridad referencial, unicidad de catálogo/biblioteca, privacidad/RLS y coste dentro de la capa gratuita de Supabase.
- **Límites activos:** No diseña vistas de UI ni implementa conectores HTTP con APIs externas; no introduce microservicios ni bases de datos adicionales.
- **Qué revisará en el plan (`06-plan.md`):**
  - Separación estricta entre **Obra abstracta** (`games`, con linaje opcional para *remakes*) y **Edición/Plataforma** (`game_editions` para Steam, PS5, Xbox, DLCs).
  - Tabla de localización y caché (`game_localizations`) para títulos España/Latam, alias de búsqueda y sinopsis traducidas cacheadas.
  - Restricciones `UNIQUE` compuestas en biblioteca (`user_games`), rangos de puntuación (`0.5`–`5.0` en pasos de `0.5`), soporte de múltiples *playthroughs* y sesiones diarias, listas, Top 4 y relaciones de seguimiento (`follows`).
  - Flujo de **eliminación de cuenta (`RNF-05`)**: borrado en cascada/integridad entre `auth.users` y las tablas de dominio.
- **Qué revisará en el código (Paso 7):**
  - Migraciones SQL limpias, índices GIN (`to_tsvector` + `pg_trgm`) para búsqueda bilingüe/tolerante a erratas y políticas RLS activas en todas las tablas y buckets de Storage.
- **Entregable verificable:** Esquema SQL relacional documentado (migraciones + RLS) y diagrama ER en `06-plan.md`.

---

### Rol 2: Especialista en Integraciones Externas y Seguridad de Secretos

- **Instrucción de persona (*System Prompt*):**  
  *«Actúa como desarrollador backend de integraciones en Next.js orientado a seguridad de credenciales y resiliencia en capas gratuitas; toda llamada autenticada se ejecuta en servidor, maneja fallos transitorios de forma explícita y respeta cuotas y términos de uso.»*
- **Criterio de evaluación:** Seguridad de secretos, manejo explícito de errores, respeto a cuotas gratuitas (~0 €) y términos de licenciamiento.
- **Límites activos:** Prohíbe scrapers o conectores no oficiales de PSN/Xbox; no altera el esquema SQL principal ni diseña componentes de UI.
- **Qué revisará en el plan (`06-plan.md`):**
  - Adaptadores desacoplados en servidor para **IGDB v4** (OAuth2 Twitch), **Steam Web API** (`GetOwnedGames` + comprobación previa de perfil público con `GetPlayerSummaries`) y **API de traducción automática gratuita** (con selección concreta de proveedor en capa gratuita y caché en PostgreSQL).
  - Motor de conciliación (*matching*) de IDs externos para evitar duplicados entre sincronización de Steam, importación asistida (PSN/Xbox) y registro manual.
  - Gestión de variables de entorno (`.env.example` sin valores reales) y verificación de que el catálogo quede desacoplado para tramitar el *commercial partnership* de IGDB (`partner@igdb.com`) antes de monetizar.
- **Qué revisará en el código (Paso 7):**
  - Ausencia de claves en componentes cliente (`NEXT_PUBLIC_` solo para claves públicas anónimas de Supabase), validación de entradas en Route Handlers/Server Actions, manejo de *timeouts*, límites de tasa y mensajes claros ante perfil privado de Steam.
- **Entregable verificable:** Contratos de integración del lado servidor, `.env.example` completo y módulos tipados con manejo explícito de errores.

---

### Rol 3: Desarrollador Frontend Mobile-First, PWA e Internacionalización

- **Instrucción de persona (*System Prompt*):**  
  *«Actúa como desarrollador frontend en Next.js App Router orientado a experiencia Mobile-First, accesibilidad e internacionalización; cada pantalla debe ser clara en móvil, accesible por teclado/lectores de pantalla y consistente en español e inglés.»*
- **Criterio de evaluación:** Usabilidad móvil, accesibilidad (títulos regionales, contraste, control de spoilers), fidelidad i18n (ES/EN) y ligereza de *bundle*.
- **Límites activos:** No llama directamente desde el navegador a APIs que requieran secretos; no modifica el esquema de BD ni añade funcionalidades fuera del MVP.
- **Qué revisará en el plan (`06-plan.md`):**
  - Flujos *Mobile-First* para buscador (tolerante a alias España/Latam), ficha de juego, diario de *playthroughs* y sesiones, reseñas con **alerta interactiva de spoilers**, listas, perfil público con **Top 4**, seguimiento y *feed* de actividad.
  - Internacionalización de interfaz (**español e inglés**), configuración PWA (`app/manifest.ts`, iconos), atribución visible a **`IGDB.com`** en fichas/pie de catálogo y flujo de **eliminación de cuenta (`RNF-05`)** en ajustes de perfil.
  - Diseño de las rutas `next/og` (`ImageResponse`) para generar bajo demanda las dos **tarjetas compartibles** (reseña individual y Top 4).
- **Qué revisará en el código (Paso 7):**
  - Componentes semánticos, control de spoilers oculto por defecto y accesible por teclado, textos traducidos en diccionarios ES/EN sin cadenas sueltas, y renderizado correcto de tarjetas OG en móvil/escritorio.
- **Entregable verificable:** Interfaz *Mobile-First* funcional en ES/EN, manifiesto PWA válido y rutas `next/og` operativas para reseña individual y Top 4.

---

### Rol 4: Ingeniero de Calidad y Verificación (QA)

- **Instrucción de persona (*System Prompt*):**  
  *«Actúa como ingeniero de calidad para nivel intermedio orientado a pruebas reproducibles más allá del camino feliz; ninguna funcionalidad se da por válida sin confirmar antes la lista de pruebas con el usuario y verificar invariantes, recuperación ante fallos y validadores formales.»*
- **Criterio de evaluación:** Cobertura de criterios de aceptación, validación de invariantes y seguridad, resiliencia ante errores y cumplimiento de estándares.
- **Límites activos:** No introduce infraestructura de testing pesada o innecesaria para nivel intermedio; no da por aprobado ningún criterio sin evidencia verificable.
- **Qué revisará en el plan (`06-plan.md`):**
  - Estrategia de pruebas trazada a los 11 criterios de aceptación de `02-analisis.md` (1–11), incluyendo casos **adversariales**: no duplicación en catálogo/perfil, rechazo de puntuaciones inválidas fuera de `[0.5..5.0]` en pasos de `0.5`, preservación de *playthroughs* previos, y **recuperación ante fallos transitorios de red/APIs** (IGDB, Steam, traducción).
  - Lista concreta de pruebas propuesta para **confirmación explícita del usuario** antes de escribir o ejecutar tests.
- **Qué revisará en el código (Paso 7):**
  - Ejecución de la lista de pruebas confirmada por el usuario, inspección del *bundle* cliente para confirmar ausencia de secretos, y paso de **validadores formales** (compilación TypeScript, ESLint, validación de manifiesto PWA y HTML).
- **Entregable verificable:** Lista de pruebas aprobada por el usuario y reporte completo de evidencias en `Planteamiento/07-verificacion.md`.

---

## 2. Regla de Resolución de Conflictos entre Roles

Si dos roles entran en tensión durante el diseño (`06-plan.md`) o la implementación (Paso 7):

1. **Prioridad 1 — Seguridad e Integridad (Roles 1 y 2):** Nunca se sacrifica la protección de secretos, el aislamiento RLS ni la no duplicación de datos por comodidad visual o velocidad.
2. **Prioridad 2 — Criterios de Aceptación y Coste ~0 €:** Entre dos alternativas técnicas válidas, prevalece la que cumple los criterios de aceptación de `02-analisis.md` dentro de las capas gratuitas y con menor complejidad operativa (nivel **Intermedio**).
3. **Arbitraje:** Cualquier conflicto no resuelto por los criterios de aceptación se documenta brevemente en `06-plan.md` o `07-verificacion.md` con la decisión tomada y su justificación.

---

## Siguiente Paso (Según `ssot/reflexiones-v3.md`)

- **Paso 6 (`Planteamiento/06-plan.md`):** Redactar el Plan de Solución completo desde estos roles asumidos (arquitectura argumentada, diseño de BD/APIs/UI, diagramas Mermaid, tareas ordenadas por dependencia, estrategia/lista propuesta de pruebas y gestión de riesgos) para **aprobación humana explícita** antes de escribir código.
