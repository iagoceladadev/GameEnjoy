# Paso 6: Plan de Solución (Gamenjoy MVP)

> **Estado:** Aprobado para ejecución incremental por fases. **Fase 1 aprobada** el 2026-12-14; fases 2–5 pendientes de autorización hasta nueva orden.  
> **Nivel de solución:** Intermedio (solicitante principiante, presupuesto ~0 €, stack cerrado en `02-analisis.md`).

---

## 1. Propuesta y Justificación

Construiremos **Gamenjoy**, una aplicación web *Mobile-First* / PWA en **Next.js (App Router) + TypeScript + Tailwind CSS** respaldada por **Supabase (PostgreSQL, Auth, Storage)** e integrada en servidor con **IGDB API v4**, **Steam Web API** y una **API de traducción gratuita** (con caché persistente).

### Aporte de cada rol activado (`05-asignacion-roles.md`)
- **Rol 1 (Arquitecto de Datos y Dominio):** Garantiza la separación canónica **Obra abstracta vs. Edición/Plataforma**, índices de búsqueda tolerantes a variantes España/Latam (`to_tsvector` + `pg_trgm`), unicidad en biblioteca sin duplicados, múltiples *playthroughs* y sesiones, RLS estricto y borrado íntegro de cuenta (`RNF-05`).
- **Rol 2 (Integraciones y Secretos):** Encapsula IGDB v4, Steam (`GetPlayerSummaries` + `GetOwnedGames`), importación asistida de PSN/Xbox (sin *scrapers*), traducción bajo demanda cacheada en BD y conciliación de IDs externos, manteniendo el 100 % de las claves privadas en variables de entorno de servidor.
- **Rol 3 (Frontend Mobile-First, PWA e i18n):** Entrega una UI clara en móvil/escritorio con selector **ES/EN**, control interactivo de spoilers accesible, manifiesto PWA, atribución visible a `IGDB.com`, flujo de eliminación de cuenta y generación bajo demanda de tarjetas compartibles (`next/og`) para reseña individual y Top 4.
- **Rol 4 (QA y Verificación):** Define la batería de pruebas unitarias, de integración, seguridad y **adversariales** (invariantes, fallos transitorios de red/APIs y validadores formales) para confirmación previa del usuario antes de implementarlas.

---

## 2. Arquitectura de Software Argumentada

### Estilo elegido: Monolito Modular en Capas sobre Next.js App Router + Supabase BaaS

La aplicación se organiza como un **único proyecto Next.js** con separación estricta en tres capas lógicas dentro de `src/`:

1. **Capa de Presentación (`src/app/`, `src/components/`):** *React Server Components* (SSR para SEO de fichas y perfiles), *Client Components* mínimos para interactividad (estrellas `0.5`–`5.0`, toggle de spoilers, selector ES/EN) y rutas `next/og`.
2. **Capa de Dominio y Casos de Uso (`src/modules/`):** Lógica pura y validaciones de negocio (conciliación de juegos, reglas de *playthroughs*, validación de rangos de puntuación, formatos de listas y Top 4), independiente de HTTP y de la UI.
3. **Capa de Infraestructura / Adaptadores (`src/lib/`):** Clientes tipados para Supabase (servidor/navegador), adaptador IGDB v4, adaptador Steam Web API y adaptador `TranslationProvider` (DeepL API Free/Developer con fallback seguro).

### Justificación frente a alternativas descartadas
- **Frente a Microservicios o Backend separado (Express/NestJS):** Añadir otro servidor duplicaría despliegue, CORS, gestión de sesiones y costes, superando el nivel Intermedio y complicando el mantenimiento para un perfil principiante.
- **Frente a lógica acoplada en componentes React:** Mezclar SQL y llamadas externas en componentes UI rompería la seguridad de secretos y dificultaría las pruebas de invariantes. El monolito modular ofrece bajo coste de cambio (si en Fase 2 se añade Nintendo Switch o se cambia el proveedor de traducción, solo se sustituye un adaptador en `src/lib/`).

### Diagrama de Arquitectura (Capas y Flujo)

```mermaid
flowchart TD
    U["Usuario (Móvil / PWA / Escritorio)"] -->|"HTTPS (ES / EN)"| UI["Next.js App Router (RSC + Client UI)"]
    UI -->|"Server Actions / Route Handlers"| DOM["Capa de Dominio (src/modules)"]
    UI -->|"Edge ImageResponse"| OG["Generador Tarjetas (next/og)"]
    DOM -->|"SQL + RLS (JWT)"| SB["Supabase (PostgreSQL + Auth + Storage)"]
    DOM -->|"Adaptadores Servidor (Env Vars)"| EXT["APIs Externas"]
    EXT -->|"OAuth2 Twitch + Apicalypse"| IGDB["IGDB API v4"]
    EXT -->|"API Key Servidor"| STEAM["Steam Web API"]
    EXT -->|"API Key Servidor + Caché BD"| TRANS["API Traducción (DeepL)"]
```

---

## 3. Diseño Técnico

### 3.1 Estructura de Carpetas Propuesta

```text
Gamenjoy/
├── .env.example                     # Plantilla sin secretos reales
├── next.config.ts
├── package.json
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql      # Tablas, índices GIN/pg_trgm y políticas RLS
│       ├── 0002_phase1_hardening.sql    # Constraints de perfil, vista pública y búsqueda por idioma
│       ├── 0003_storage_avatars.sql     # Bucket de avatares y políticas RLS en Storage
│       └── 0004_catalog_search_rpc.sql  # RPC parametrizada FTS + pg_trgm para búsqueda localizada
├── messages/
│   ├── es.json                      # Diccionario UI en español
│   └── en.json                      # Diccionario UI en inglés
└── src/
    ├── app/
    │   ├── manifest.ts              # Manifiesto PWA
    │   ├── [locale]/                # Rutas bilingües (es / en)
    │   │   ├── page.tsx             # Inicio / Feed social
    │   │   ├── search/page.tsx      # Buscador unificado
    │   │   ├── games/[slug]/page.tsx# Ficha canónica + ediciones + reseñas
    │   │   ├── u/[handle]/page.tsx  # Perfil público + Top 4 + listas
    │   │   ├── library/page.tsx     # Biblioteca + importación Steam / asistida
    │   │   └── settings/page.tsx    # Idioma, vinculación Steam, eliminar cuenta
    │   └── api/
    │       ├── og/review/[id]/route.tsx  # Tarjeta compartible reseña
    │       ├── og/top4/[handle]/route.tsx# Tarjeta compartible Top 4
    │       ├── sync/steam/route.ts       # Sincronización Steam servidor
    │       └── account/route.ts          # Eliminación de cuenta (RNF-05)
    ├── modules/
    │   ├── catalog/                 # Conciliación Obra/Edición y búsqueda
    │   ├── library/                 # Biblioteca, playthroughs y sesiones
    │   ├── reviews/                 # Puntuación 0.5-5.0, spoilers, listas, Top 4
    │   └── social/                  # Follows y feed de actividad
    └── lib/
        ├── supabase/                # Clientes server.ts, client.ts, admin.ts
        ├── igdb/                    # Cliente OAuth2 + Apicalypse
        ├── steam/                   # Cliente GetPlayerSummaries + GetOwnedGames
        └── translate/               # Interfaz TranslationProvider + adaptador DeepL
```

### 3.2 Modelo de Datos (PostgreSQL / Supabase)

```mermaid
erDiagram
    PROFILES ||--o{ USER_GAMES : "tiene"
    PROFILES ||--o{ REVIEWS : "escribe"
    PROFILES ||--o{ LISTS : "crea"
    PROFILES ||--o{ USER_TOP4 : "destaca"
    PROFILES ||--o{ FOLLOWS : "sigue/es seguido"
    GAMES ||--o{ GAMES : "remake_of (linaje)"
    GAMES ||--o{ GAME_LOCALIZATIONS : "localiza/cachea"
    GAMES ||--o{ GAME_EDITIONS : "tiene ediciones"
    GAMES ||--o{ REVIEWS : "recibe"
    GAMES ||--o{ USER_TOP4 : "aparece en"
    GAME_EDITIONS ||--o{ USER_GAMES : "registrada en"
    USER_GAMES ||--o{ PLAYTHROUGHS : "contiene"
    PLAYTHROUGHS ||--o{ PLAY_SESSIONS : "registra"
    LISTS ||--o{ LIST_ITEMS : "incluye"
    GAMES ||--o{ LIST_ITEMS : "incluido en"
```

#### Reglas clave del esquema SQL
- **`profiles`**: `id (PK -> auth.users.id ON DELETE CASCADE)`, `handle (UNIQUE)`, `display_name`, `bio`, `avatar_url`, `steam_id`, `preferred_locale ('es'|'en')`.
- **`games` (Obra abstracta)**: `id`, `igdb_id (UNIQUE)`, `slug (UNIQUE)`, `canonical_title`, `category ('main'|'remake'|'dlc')`, `parent_game_id (FK -> games.id, nullable)` para linaje de *remakes* o DLCs, `cover_url`, `release_year`, `developer`.
- **`game_localizations`**: `id`, `game_id (FK)`, `locale ('es-ES'|'es-419'|'en')`, `localized_title`, `aliases (text[])`, `synopsis`, `is_auto_translated (boolean)`, `search_vector (tsvector GENERATED ALWAYS)`. Índice GIN sobre `search_vector` y `pg_trgm` sobre títulos/alias.
- **`game_editions` (Edición / Plataforma)**: `id`, `game_id (FK)`, `platform ('steam'|'ps5'|'ps4'|'xbox_series'|'xbox_one'|'other')`, `edition_name`, `external_store_id`, con restricción `UNIQUE(platform, external_store_id)` cuando exista ID externo.
- **`user_games` (Biblioteca sin duplicados)**: `id`, `user_id (FK -> profiles.id ON DELETE CASCADE)`, `game_edition_id (FK)`, `playtime_minutes (int >= 0)`, `source ('steam_sync'|'assisted'|'manual')`, `last_synced_at`, con **`UNIQUE(user_id, game_edition_id)`** para impedir duplicados.
- **`playthroughs` y `play_sessions`**: `playthroughs` (`id`, `user_game_id ON DELETE CASCADE`, `status`, `started_at`, `finished_at`, `notes`); `play_sessions` (`id`, `playthrough_id ON DELETE CASCADE`, `session_date`, `duration_minutes > 0`, `note`).
- **`reviews`**: `id`, `user_id`, `game_id`, `rating (numeric(2,1) CHECK (rating >= 0.5 AND rating <= 5.0 AND mod(rating * 10, 5) = 0))`, `body`, `has_spoilers (boolean)`, `UNIQUE(user_id, game_id)`.
- **`user_top4`**: `user_id`, `slot (1..4)`, `game_id`, con `PRIMARY KEY(user_id, slot)` y `UNIQUE(user_id, game_id)`.
- **`lists`, `list_items` y `follows`**: `lists` (`is_public`), `list_items` (`UNIQUE(list_id, game_id)`, `position`), `follows` (`PRIMARY KEY(follower_id, following_id)`, `CHECK (follower_id <> following_id)`).
- **RLS (Row Level Security):** Lectura pública de catálogo, perfiles, reseñas, Top 4 y listas públicas; escritura/edición/borrado restringida al propietario (`auth.uid() = user_id`), incluyendo borrado en cascada al eliminar cuenta (`RNF-05`).

### 3.3 Flujo de Sincronización Steam y Conciliación sin Duplicados

```mermaid
sequenceDiagram
    actor U as Usuario
    participant UI as Next.js UI
    participant API as /api/sync/steam
    participant ST as Steam Web API
    participant IG as IGDB API v4
    participant DB as Supabase (PostgreSQL)

    U->>UI: Pulsa "Sincronizar Steam" (con SteamID)
    UI->>API: POST /api/sync/steam (sesión JWT)
    API->>ST: GetPlayerSummaries(steamid)
    alt Perfil privado (communityvisibilitystate != 3)
        ST-->>API: Privado
        API-->>UI: 422 + Guía clara para hacer públicos los juegos
    else Perfil público
        API->>ST: GetOwnedGames(steamid, include_appinfo=1)
        ST-->>API: Lista (appid, name, playtime_forever)
        loop Por lote paginado de juegos
            API->>DB: Buscar game_editions por ('steam', appid)
            alt No existe en caché local
                API->>IG: Buscar por external_games (Steam appid) / nombre
                IG-->>API: Metadatos obra + carátula
                API->>DB: Upsert games + game_editions
            end
            API->>DB: Upsert user_games ON CONFLICT (user_id, game_edition_id) DO UPDATE playtime_minutes
        end
        API-->>UI: Resumen (importados / actualizados / omitidos)
    end
```

### 3.4 Contratos Clave de Integración y Seguridad
- **Variables de entorno (`.env.example`):**
  - Públicas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`.
  - Privadas (solo servidor): `SUPABASE_SERVICE_ROLE_KEY`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `STEAM_API_KEY`, `DEEPL_API_KEY`.
- **Traducción automática de sinopsis:** Si IGDB no devuelve sinopsis en español, `TranslationProvider` invoca DeepL API Free/Developer (`DEEPL_API_KEY`) una sola vez, guarda el resultado en `game_localizations` (`is_auto_translated = true`) y, ante fallo o cuota agotada, hace *fallback* limpio al texto en inglés con indicador visual sin romper la ficha.
- **Atribución IGDB:** Pie de ficha y pie de página con enlace visible a `IGDB.com`.
- **Tarjetas compartibles (`next/og`):**
  - `/api/og/review/[id]`: PNG `1200x630` con carátula, título, estrellas, extracto (ocultando texto si `has_spoilers = true` con aviso de spoiler) y `@handle`.
  - `/api/og/top4/[handle]`: PNG `1200x630` con las 4 carátulas del Top 4, nombre y `@handle`.

---

## 4. Plan de Ejecución por Fases (Ordenado por Dependencia)

El desarrollo del Paso 7 se divide en **5 fases incrementales**. Cada fase entrega un incremento funcional verificable antes de pasar a la siguiente:

```mermaid
flowchart LR
    F1["Fase 1: Cimientos, BD y Auth"] --> F2["Fase 2: Catálogo IGDB, Búsqueda y Traducción"]
    F2 --> F3["Fase 3: Biblioteca, Steam Sync y Diario"]
    F3 --> F4["Fase 4: Social, Spoilers y Tarjetas OG"]
    F4 --> F5["Fase 5: QA Adversarial y Cierre MVP"]
```

### Fase 1: Cimientos, Esquema de Datos y Autenticación
- **Objetivo:** Dejar lista la base del proyecto, la estructura relacional en Supabase con RLS, la internacionalización ES/EN, la PWA y el ciclo completo de cuenta de usuario.
- **Bloques:**
  1. **Cimientos del proyecto y configuración segura:** Inicializar Next.js + TypeScript + Tailwind, `.env.example`, clientes Supabase, diccionarios i18n (`es.json` / `en.json`), `app/manifest.ts` (PWA) e iconos. *(Roles 2 y 3)*
  2. **Esquema relacional y RLS en Supabase:** Migración `0001_initial_schema.sql` con Obra vs. Edición, localizaciones, biblioteca sin duplicados, *playthroughs*/sesiones, reseñas, Top 4, listas, `follows`, índices GIN/`pg_trgm` y políticas RLS. *(Rol 1)*
  3. **Autenticación, perfil básico y eliminación de cuenta:** Registro/login con Supabase Auth, creación automática de `profiles`, edición de `@handle`/idioma y flujo de borrado de cuenta (`/api/account`, `RNF-05`). *(Roles 1 y 3)*
- **Hito verificable:** La app arranca en local en ES/EN con manifiesto PWA válido; un usuario puede registrarse, editar su perfil y eliminar su cuenta con integridad en BD.

### Fase 2: Catálogo Canónico, Búsqueda Bilingüe y Traducción Cacheada
- **Objetivo:** Disponer del catálogo sin duplicados conectado a IGDB v4, búsqueda tolerante a variantes España/Latam/EN y sinopsis en español cacheadas.
- **Bloques:**
  4. **Catálogo, IGDB v4, búsqueda y traducción:** Adaptadores servidor IGDB v4 (OAuth2 Twitch) y `TranslationProvider` (DeepL Free/Developer con caché en `game_localizations` y *fallback* a inglés), motor de conciliación Obra/Edición, buscador unificado y ficha de juego con atribución visible a `IGDB.com`. *(Roles 1, 2 y 3)*
- **Hito verificable:** Buscar un título en español (España/Latam) o inglés muestra una única ficha canónica con sus ediciones/plataformas y sinopsis traducida y cacheada en PostgreSQL.

### Fase 3: Biblioteca Personal, Sincronización Steam y Diario de Juego
- **Objetivo:** Permitir importar bibliotecas sin duplicados y registrar el progreso diario de partidas.
- **Bloques:**
  5. **Biblioteca, Steam Sync, PSN/Xbox asistido y diario:** Endpoint `/api/sync/steam` (validación previa de perfil público con `GetPlayerSummaries` + `GetOwnedGames` por lotes), importación asistida/manual de PSN/Xbox sin duplicar `user_games`, y registro de múltiples *playthroughs* y sesiones diarias. *(Roles 2 y 3)*
- **Hito verificable:** Sincronizar Steam o registrar manualmente el mismo juego actualiza/vincula la entrada sin duplicarla, y permite gestionar ≥ 2 *playthroughs* y sesiones independientes.

### Fase 4: Capa Social, Reseñas con Spoilers y Tarjetas Compartibles
- **Objetivo:** Completar la identidad social tipo Letterboxd y la viralidad mediante imágenes compartibles.
- **Bloques:**
  6. **Reseñas, listas, Top 4, seguimiento y tarjetas `next/og`:** Puntuación `0.5`–`5.0` en pasos de `0.5`, reseñas con alerta interactiva de spoilers, listas personalizadas, configuración de Top 4, `follows` + *feed* de actividad, y endpoints `/api/og/review/[id]` y `/api/og/top4/[handle]`. *(Roles 1 y 3)*
- **Hito verificable:** Flujo social completo operativo en móvil/escritorio y generación dinámica de ambas tarjetas PNG compartibles.

### Fase 5: Validación Integral, Pruebas Adversariales y Cierre del MVP
- **Objetivo:** Verificar formalmente todos los criterios de aceptación, invariantes y seguridad antes de cerrar el MVP.
- **Bloques:**
  7. **Ejecución de QA y cierre:** Ejecución de la lista de 28 pruebas confirmada por el usuario (Sección 6), validadores formales (`tsc --noEmit`, `eslint`, manifiesto PWA/HTML), inspección de *bundle* cliente sin secretos y registro de evidencias en `Planteamiento/07-verificacion.md`. *(Rol 4)*
- **Hito verificable:** Reporte en `Planteamiento/07-verificacion.md` con todos los criterios de aceptación aprobados, habilitando el **Paso 8 (Retrospectiva)**.

---

## 5. Criterios de Aceptación (*Definition of Done*)

El MVP se considerará terminado cuando se verifique con evidencia en `07-verificacion.md` que se cumplen los **11 criterios de aceptación de `02-analisis.md`**:

1. **Unicidad del catálogo (Obra vs. Edición):** un mismo juego disponible en varias plataformas y con un DLC asociado muestra una única ficha principal que lista sus ediciones/plataformas y contenidos vinculados.
2. **Importación y registro sin duplicados:** la sincronización de Steam, la importación asistida de PSN/Xbox y el registro manual actualizan o vinculan registros existentes sin duplicar entradas en `user_games`.
3. **Múltiples *playthroughs* y sesiones diarias:** se pueden registrar al menos 2 partidas independientes y varias sesiones por juego sin sobrescribir el historial.
4. **Flujo completo de usuario:** búsqueda (España/Latam/EN), ficha, puntuación válida `0.5`–`5.0` en pasos de `0.5` (rechazando `0.0`, `5.5`, `3.3`), reseña con spoiler oculto por defecto hasta interacción y perfil público con Top 4.
5. **Localización e interfaz bilingüe:** la UI alterna entre español e inglés; las sinopsis en español se muestran traducidas y cacheadas, con *fallback* controlado a inglés si falla la traducción.
6. **Seguridad de secretos:** ausencia de claves privadas en el código fuente y en el *bundle* enviado al cliente; todas las llamadas autenticadas se ejecutan en servidor con variables de entorno.
7. **Tarjetas compartibles:** rutas `next/og` operativas para reseña individual y Top 4, devolviendo PNG con el contenido correcto y respetando spoilers/privacidad.
8. **Listas personalizadas:** creación de listas públicas y privadas, adición de juegos, ordenamiento y respeto de permisos (la lista privada no es accesible por terceros).
9. **Seguimiento y *feed* social:** seguir/dejar de seguir usuarios refleja sus actividades públicas en el *feed* sin filtrar contenido privado.
10. **PWA y Mobile-First:** manifiesto PWA válido e instalable, vistas principales sin desbordamiento horizontal en móvil y cumplimiento del presupuesto de rendimiento medible definido en la Sección 6.
11. **Privacidad y eliminación de cuenta:** el usuario puede eliminar su cuenta desde ajustes; la sesión queda invalidada y sus datos personales dejan de ser accesibles conforme a la política definida, sin contraseñas en texto plano.

---

## 6. Estrategia y Lista Propuesta de Pruebas (Pendiente de Confirmación)

> **Regla de `AGENTS.md` / `ssot/reflexiones-v3.md`:** Antes de escribir o ejecutar tests en el Paso 7, esta lista queda propuesta para tu **confirmación explícita**.

### Condiciones de aislamiento

- **Unitarias (Grupo A):** funciones puras de dominio sin red, sin reloj real y sin base de datos; entradas/salidas deterministas.
- **Integración (Grupo B):** base de datos PostgreSQL/Supabase de pruebas dedicada con migraciones aplicadas; cada test se ejecuta dentro de una transacción con *rollback* o con limpieza de datos por test; usuarios/*fixtures* creados por el propio test; APIs externas (IGDB, Steam, DeepL) sustituidas por *mocks* de `fetch`, sin tráfico de red real ni credenciales de producción.
- **Aceptación/E2E (Grupo C):** build de pruebas con BD sembrada y APIs externas simuladas; navegador headless o cliente HTTP con sesión de usuario de prueba; datos aislados por ejecución.
- **Adversariales/Seguridad (Grupo D):** mismos *mocks* y BD de pruebas; se prueban tanto la capa de dominio como PostgreSQL/RLS usando clientes con JWT anónimo, autenticado y (solo en servidor) *service role*.
- **Rendimiento (Grupo E):** build de producción (`next build && next start`) con conjunto de datos semilla reproducible; sin depuración activa.
- **Validadores formales (Grupo F):** sobre el código y artefactos generados por el build, sin mocks ni servidor en ejecución salvo donde el validador lo requiera.

### A. Pruebas Unitarias y de Dominio (aisladas, sin red)
1. **Validación de rango de puntuación:** acepta `0.5`, `1.0`, ..., `5.0`; rechaza `0.0`, `5.5`, `-1`, `3.3`, `NaN` y valores no numéricos.
2. **Motor de conciliación Obra/Edición:** dado un juego ya registrado manualmente en Steam, al llegar el mismo `appid` desde Steam Sync devuelve acción `update` (sin duplicar); vínculos externos de PSN/Xbox y títulos asistidos se resuelven contra la misma obra/edición canónica.
3. **Lógica de Top 4:** rechaza más de 4 juegos o juegos repetidos en distintos *slots* del mismo usuario.
4. **Control de spoilers y formato de tarjetas:** verifica que una reseña con `has_spoilers=true` no expone el texto en el resumen de la tarjeta OG ni en el renderizado inicial sin interacción.
5. **Encapsulación e inmutabilidad del dominio:** los repositorios/servicios no devuelven referencias internas mutables; modificar el objeto devuelto no altera el estado interno; no se pueden alterar atributos validados (puntuación, estado, Top 4) sin pasar por las reglas de dominio.

### B. Pruebas de Integración y Contratos (mocks de APIs externas / BD de pruebas)
6. **Sincronización Steam con perfil privado vs. público:** ante `communityvisibilitystate != 3`, `/api/sync/steam` devuelve error controlado `422` sin modificar la biblioteca; ante perfil público, inserta/actualiza `user_games` de forma idempotente (ejecutar 2 veces seguidas mantiene el mismo conteo y horas actualizadas).
7. **Caché de traducción de sinopsis:** la primera consulta sin sinopsis en español llama una vez a `TranslationProvider` y guarda en `game_localizations`; la segunda consulta lee de BD sin volver a llamar a la API externa.
8. **Múltiples *playthroughs* y sesiones:** crear 2 *playthroughs* y 3 sesiones asociadas mantiene intacto el primer *playthrough* al actualizar el segundo.
9. **Fallback de traducción:** ante *timeout*, error HTTP o cuota agotada de DeepL, la ficha muestra la sinopsis en inglés con indicador visual sin romperse; la caché no se contamina con valores vacíos/erróneos y una petición posterior con el proveedor recuperado traduce correctamente.
10. **Importación asistida PSN/Xbox y conciliación:** importar manualmente un juego/asistido y después sincronizar Steam con el mismo juego actualiza el registro existente (mismo `user_game`) sin crear duplicados.
11. **IGDB: token OAuth y límite de tasa:** ante `401` por token caducado se renueva el token y reintenta; ante `429` se aplica *backoff* y reintento acotado; el catálogo no duplica obras/ediciones en caché local.
12. **Fallo parcial de sincronización por lotes:** simular un error de red o de escritura en BD a mitad de un lote de Steam Sync; no deben quedar registros corruptos ni parciales inconsistentes (*rollback*/estado consistente) y una ejecución posterior se recupera limpiamente sin duplicar.

### C. Pruebas de Aceptación / End-to-End (flujos completos)
13. **Catálogo Obra vs. Edición:** un mismo juego en Steam y PS5 con un DLC asociado aparece como una única ficha principal en la búsqueda, listando sus ediciones/plataformas y DLCs vinculados.
14. **Búsqueda y ficha localizada:** búsqueda por alias España/Latam y por título original en inglés resuelve al mismo juego canónico; la ficha muestra sinopsis en español (traducida y cacheada cuando falte).
15. **Flujo completo autenticado:** un usuario busca un juego, lo añade a su biblioteca, lo puntúa en pasos válidos de `0.5`, publica una reseña con spoiler oculto por defecto hasta pulsar «Mostrar spoiler» y configura su Top 4 visible en su perfil público.
16. **Listas y permisos:** un usuario crea una lista privada y otra pública, añade juegos y cambia el orden; la privada no es accesible por terceros ni aparece en vistas públicas; la pública aparece ordenada en su perfil; un no propietario no puede modificarlas.
17. **Seguimiento y *feed*:** A sigue a B y ve sus actividades públicas en el *feed*; al dejar de seguir desaparecen; actividades de perfiles o listas privadas no se filtran.
18. **Tarjetas compartibles:** las rutas `/api/og/review/[id]` y `/api/og/top4/[handle]` devuelven `200` con `Content-Type: image/png` y contenido esperado (carátula, puntuación/cita o 4 juegos); devuelven `404/400` controlados si el recurso no existe o no es público; una reseña con spoilers no revela el texto.
19. **Internacionalización ES/EN:** el selector cambia los textos de la interfaz entre español e inglés en las vistas principales; los diccionarios `es.json`/`en.json` mantienen las mismas claves y no hay cadenas sueltas sin traducir.
20. **PWA y Mobile-First:** el manifiesto es válido e instalable (nombre, `start_url`, `display: "standalone"`, iconos 192×192 y 512×512 accesibles); las vistas principales se renderizan en viewport móvil sin desbordamiento horizontal.
21. **Eliminación de cuenta (`RNF-05`):** desde ajustes, un usuario autenticado elimina su cuenta; la sesión queda invalidada y sus datos personales (perfil, biblioteca, reseñas, listas, seguimientos) dejan de ser accesibles conforme a la política definida.

### D. Pruebas Adversariales y de Seguridad (más allá del camino feliz)
22. **Mutación indebida de invariantes / RLS (escritura):** insertar directamente `rating = 4.2`, duplicar `(user_id, game_edition_id)` o modificar/borrar una reseña ajena falla en la capa de validación y en PostgreSQL/RLS.
23. **Acceso no autorizado / IDOR (lectura y endpoints):** un usuario no puede leer una lista privada ajena, datos privados de perfil ni modificar recursos de otro; `/api/sync/steam` y `/api/account` rechazan peticiones sin JWT válido; `SUPABASE_SERVICE_ROLE_KEY` no se usa en rutas cliente ni se expone.
24. **Recuperación ante fallos transitorios de E/S y red:** simular *timeout*, HTTP 500 y fallo de escritura en BD en IGDB, Steam, DeepL o Supabase; verificar *rollback*/estado consistente, ausencia de registros corruptos o a medias y que la petición/reintento posterior se recupera limpiamente (incluidas colas de promesas/reintentos).
25. **Seguridad de secretos en *bundle* y repositorio:** construir la aplicación (`next build`) e inspeccionar la salida cliente para confirmar ausencia total de `TWITCH_CLIENT_SECRET`, `STEAM_API_KEY`, `DEEPL_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY`; escanear el repositorio en busca de claves/credenciales versionadas.

### E. Pruebas de Rendimiento (build de producción con datos semilla)
26. **Presupuesto medible Mobile-First:** en build de producción con datos semilla, Lighthouse móvil sobre inicio/búsqueda/ficha alcanza `Performance ≥ 80` y `LCP ≤ 2.5 s`; una búsqueda cacheada responde en `< 500 ms` (p95 en servidor local de pruebas); la generación de tarjeta OG responde en `< 1.5 s` (p95). Los umbrales definitivos se fijan al aprobar esta lista.

### F. Validadores Formales y Estándares
27. **TypeScript, linter y build:** `tsc --noEmit`, `eslint` y `next build` finalizan sin errores.
28. **Estándares estrictos y PWA:** validación formal del HTML5 de las vistas principales (p. ej. W3C Nu HTML Checker o `html-validate`), validación del manifiesto PWA (`manifest.webmanifest`: JSON válido y campos/iconos exigidos), validación JSON de diccionarios `es.json`/`en.json` con paridad de claves, y verificación de HTML semántico/atributos accesibles (ARIA, foco por teclado) en el control de spoilers.

### Trazabilidad: criterios de aceptación (`02-analisis.md` 1–11) ↔ pruebas

| Criterio de aceptación | Pruebas que lo cubren |
| :--- | :--- |
| 1. Catálogo Obra vs. Edición sin duplicados | 2, 13, 22 |
| 2. Importación/registro sin duplicados | 2, 6, 10, 12, 22 |
| 3. Múltiples *playthroughs* y sesiones | 8 |
| 4. Búsqueda, ficha, puntuación, reseña con spoilers y Top 4 | 1, 3, 4, 14, 15 |
| 5. Localización española e interfaz bilingüe ES/EN | 7, 9, 14, 19 |
| 6. Seguridad de secretos | 25, 27 |
| 7. Tarjetas compartibles (reseña y Top 4) | 4, 18 |
| 8. Listas personalizadas (públicas/privadas y orden) | 16, 23 |
| 9. Seguimiento y *feed* social con privacidad | 17, 23 |
| 10. PWA, Mobile-First y rendimiento | 20, 26, 28 |
| 11. Privacidad y eliminación de cuenta | 21, 23 |
| *Transversal: resiliencia, invariantes y estándares* | 5, 9, 11, 12, 22, 23, 24, 27, 28 |

---

## 7. Riesgos, Mitigaciones y Plan de Reversión

| Riesgo | Mitigación en el diseño | Plan de reversión |
| :--- | :--- | :--- |
| Perfil de Steam privado bloquea sync | Comprobación previa con `GetPlayerSummaries` + instrucciones visuales paso a paso y registro manual alternativo | Desactivar botón de sync temporalmente manteniendo registro manual/asistido operativo |
| Cuota gratuita de traducción agotada | Caché permanente en `game_localizations` + interfaz `TranslationProvider` desacoplada | Activar *fallback* automático a sinopsis en inglés con etiqueta informativa |
| Límites de capa gratuita Supabase/Vercel | Caché agresiva de catálogo IGDB en PostgreSQL y sincronización Steam por lotes | Reducir tamaño de lote y desactivar rutas pesadas no críticas sin pérdida de datos |
| Activación futura de pagos con IGDB | Catálogo desacoplado + atribución `IGDB.com` desde el día 1; bloqueo de pasarelas hasta aprobar `partner@igdb.com` | Mantener el producto sin monetización hasta recibir confirmación de *partnership* |

---

## 8. Punto de Control: Aprobación Humana (*Human-in-the-Loop*)

- [x] **Plan aprobado por el usuario:** Aprobada la **Fase 1** (`2026-12-14`) y la **Fase 2** (`2026-12-14`, confirmación en chat: *"fase 2"*). Fases 3–5 pendientes de ejecución hasta nueva orden.
- [x] **Lista de pruebas (Sección 6) confirmada por el usuario:** Confirmada (`2026-12-14`).

> **Nota:** La Fase 1 fue aprobada y ejecutada; las evidencias y desviaciones están registradas en `Planteamiento/07-verificacion.md`. Las fases 2–5 requieren autorización explícita antes de continuar.
