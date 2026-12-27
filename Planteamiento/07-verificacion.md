# Paso 7: Implementación y Verificación

> **Estado actual:** **Fase 1 implementada y verificada en local**; **Fase 2 implementada, endurecida y verificada en local (`typecheck`, `lint`, `build` y escaneo de bundle cliente ✅)**; verificación E2E contra Supabase/IGDB/DeepL reales queda **pendiente** (sin `.env.local` ni credenciales). Fases 3–5 no iniciadas (pendientes de autorización explícita).
> **Fecha de actualización:** 2026-12-27
> **Plan de referencia:** `Planteamiento/06-plan.md` (Sección 4, Fases incrementales; Sección 6, lista de 28 pruebas confirmada para la Fase 5).

---

## 1. Alcance ejecutado: Fase 1 (Cimientos, BD y Auth)

### Bloques completados
- [x] **Bloque 1 — Cimientos del proyecto:** Next.js 15 (App Router) + TypeScript + Tailwind CSS 4, `.env.example`, clientes Supabase (`client`, `server`, `admin`, `config`), diccionarios i18n `messages/es.json` y `messages/en.json`, `app/manifest.ts` e iconos PWA reales (`192x192`, `512x512`).
- [x] **Bloque 2 — Esquema relacional y RLS:** migraciones `0001_initial_schema.sql` y `0002_phase1_hardening.sql` (catálogo Obra/Edición, localizaciones, biblioteca sin duplicados, playthroughs/sesiones, reseñas, Top 4, listas, follows, índices de búsqueda y políticas RLS).
- [x] **Bloque 3 — Autenticación, perfil y eliminación de cuenta:** registro/login con Supabase Auth, trigger de creación de `profiles`, perfil público, ajustes de perfil vía `PATCH /api/profile`, refresco de sesión con `src/middleware.ts` y eliminación de cuenta vía `DELETE /api/account` con borrado en cascada desde `auth.users`.

### Hito verificable de Fase 1
1. **App arranca en local en ES/EN con manifiesto PWA válido:** ✅ verificado (build de producción + smoke test HTTP).
2. **Un usuario puede registrarse, editar su perfil y eliminar su cuenta con integridad en BD:** ⚠️ implementado y compilado; **pendiente de verificación E2E manual contra Supabase real** (el repositorio no contiene credenciales).

---

## 2. Evidencias de verificación local (Fase 1)

| Comprobación | Comando / método | Resultado | Fecha |
| :--- | :--- | :--- | :--- |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | ✅ Exit 0, sin errores | 2026-12-14 |
| Linter | `npm run lint` (`eslint .`) | ✅ Exit 0, sin errores | 2026-12-14 |
| Build de producción | `npm run build` | ✅ Exit 0; rutas ES/EN, manifiesto, API y middleware generadas; sin warning de lockfile raíz | 2026-12-14 |
| Redirección raíz | `next start` + `curl /` | ✅ `307` → `/es` | 2026-12-14 |
| Rutas localizadas | `curl /es`, `/en` | ✅ `200` ambas | 2026-12-14 |
| Atributo `lang` | HTML servido en `/es` y `/en` | ✅ `/es` → `<html lang="es">`; `/en` → `<html lang="en">` | 2026-12-14 |
| Manifiesto PWA | `GET /manifest.webmanifest` | ✅ JSON con `name`, `short_name`, `start_url: "/es"`, `display: "standalone"` e iconos 192/512 | 2026-12-14 |
| Iconos PWA | Inspección de archivos PNG | ✅ PNG válidos 192×192 y 512×512 | 2026-12-14 |
| Diccionarios i18n | Comparación de claves ES/EN | ✅ 99 claves en ambos, paridad exacta (incluye claves de catálogo/búsqueda y 404) | 2026-12-14 |
| Secretos en repositorio | Búsqueda de patrones de claves/tokens | ✅ Sin hallazgos | 2026-12-14 |
| Secretos en bundle cliente | Búsqueda en `.next/static` de variables privadas | ✅ Sin nombres de variables privadas en el bundle | 2026-12-14 |
| Pruebas automatizadas | — | ⏳ No ejecutadas: la lista de 28 pruebas está confirmada para la **Fase 5** | 2026-12-14 |

---

## 3. Correcciones aplicadas tras la auditoría de Fase 1

1. **i18n del documento:** layout raíz movido a `src/app/[locale]/layout.tsx` con `<html lang={locale}>` y metadatos localizados; `/` redirigido por middleware a `/es`.
2. **Refresco de sesión Supabase:** añadido `src/middleware.ts` con `createServerClient` + `getAll`/`setAll` y `await supabase.auth.getUser()`.
3. **Validación de perfil en servidor y BD:** nuevo `PATCH /api/profile` (valida sesión, cuerpo y reglas de dominio), `SettingsForm` ya no actualiza `profiles` directamente desde el navegador, y `0002_phase1_hardening.sql` añade `CHECK` de longitud de `display_name`/`bio` y formato de `steam_id`.
4. **Handle duplicado y errores de Auth:** comprobación previa contra `profiles_public` y mensajes localizados (sin mostrar mensajes crudos de Supabase al usuario).
5. **Privacidad de perfiles:** política RLS de `profiles` restringida a lectura del propietario (`auth.uid() = id`) y creación de la vista `public.profiles_public` con solo columnas públicas para anónimos/autenticados; la página de perfil público y la comprobación de handle usan la vista.
6. **Errores de API:** `/api/account` y `/api/profile` devuelven códigos de error genéricos; los detalles internos se registran solo en servidor (`console.error`) y no se envían al cliente.
7. **Cadenas fijas:** `aria-label` de navegación, errores de validación y mensajes de guardado/autenticación movidos a `messages/es.json` y `messages/en.json`.
8. **Esquema de búsqueda:** `update_game_localization_search_vector()` usa configuración `english` para `locale = 'en'` y `spanish` para el resto; añadido índice trigram sobre alias mediante función `IMMUTABLE` `aliases_to_text(text[])`.
9. **Documentación:** `fuentes.md` restaurado en la raíz; fuente de DeepL marcada como verificación parcial/honesta; `06-plan.md` actualizado (estado aprobado Fase 1, 28 pruebas en Fase 5, migración 0002 listada); `README.md` actualizado con estructura y estado reales; `Planteamiento/07-verificacion.md` creado.
10. **Build e higiene:** `outputFileTracingRoot` fijado en `next.config.ts` (elimina warning de lockfile raíz); `.gitignore` ampliado con `*.tsbuildinfo` y `next-env.d.ts`.

---

## 4. Desviaciones respecto al plan (`06-plan.md`) y justificación

| Plan original | Implementación | Motivo |
| :--- | :--- | :--- |
| `game_localizations.search_vector` como columna `GENERATED ALWAYS` | Columna `tsvector` normal actualizada por trigger `BEFORE INSERT OR UPDATE` | Permite elegir `regconfig` (`spanish`/`english`) según `locale` en cada fila y mantener `updated_at`; funcionalmente equivalente para búsqueda |
| Una sola migración `0001_initial_schema.sql` | Migración adicional `0002_phase1_hardening.sql` | Mantener `0001` intacta y aplicar de forma incremental las restricciones/vista/índices de endurecimiento de Fase 1 |
| Lista de pruebas de Fase 5 con 11 pruebas | Lista ampliada a 28 pruebas en `06-plan.md` Sección 6 | Cierre de brechas detectadas en auditoría frente a `ssot/reflexiones-v3.md` |
| `profiles` con lectura pública (`SELECT true`) | Lectura propia + vista `profiles_public` | Evitar exposición pública de `steam_id` y `preferred_locale` a través de la API |

---

## 5. Estado de los criterios de aceptación (`02-analisis.md` 1–11)

| # | Criterio | Estado actual | Evidencia / pendiente |
| :--- | :--- | :--- | :--- |
| 1 | Catálogo Obra vs. Edición sin duplicados | ⏳ Pendiente (Fases 2/3/5) | Esquema y restricciones creados en `0001`; falta implementación de catálogo/búsqueda y pruebas |
| 2 | Importación/registro sin duplicados | ⏳ Pendiente (Fases 2/3/5) | `user_games UNIQUE` y esquema listos; falta sync/importación |
| 3 | Múltiples *playthroughs* y sesiones | ⏳ Pendiente (Fases 3/5) | Tablas y RLS creadas; falta UI/API y pruebas |
| 4 | Búsqueda, ficha, puntuación, reseña con spoilers y Top 4 | ⏳ Pendiente (Fases 2/4/5) | Esquema y RLS listos; faltan funcionalidades |
| 5 | Localización española e interfaz bilingüe ES/EN | 🟡 Parcial | Base i18n, paridad de diccionarios y `lang` por locale verificados; falta catálogo/traducción (Fase 2) y pruebas E2E |
| 6 | Seguridad de secretos | 🟡 Parcial | Sin secretos en repo/bundle estático; falta prueba formal de Fase 5 con variables reales/configuradas |
| 7 | Tarjetas compartibles (reseña y Top 4) | ⏳ Pendiente (Fase 4/5) | No implementadas |
| 8 | Listas personalizadas | ⏳ Pendiente (Fases 4/5) | Tablas y RLS con permisos listos; falta implementación |
| 9 | Seguimiento y *feed* social | ⏳ Pendiente (Fases 4/5) | Tabla `follows` y RLS listas; falta implementación |
| 10 | PWA, Mobile-First y rendimiento | 🟡 Parcial | Manifiesto/iconos/rutas ES-EN verificados; faltan pruebas de viewport móvil y presupuesto de rendimiento (Fase 5) |
| 11 | Privacidad y eliminación de cuenta | 🟡 Parcial | Ruta `DELETE /api/account` con JWT + confirmación + cascada implementada; pendiente E2E manual contra Supabase real y prueba formal |

---

## 6. Pendiente para cerrar la verificación de Fase 1

1. Configurar un proyecto Supabase de pruebas, aplicar `0001_initial_schema.sql` y `0002_phase1_hardening.sql`, y rellenar `.env.local` (no versionado).
2. Verificar manualmente el hito de Fase 1:
   - registro con handle nuevo y con handle duplicado (error controlado);
   - inicio/cierre de sesión y persistencia/refresco de cookies;
   - edición de perfil válida e inválida (longitudes y `steam_id` rechazados también a nivel de API/BD);
   - perfil público accesible sin exponer `steam_id`/`preferred_locale`;
   - eliminación de cuenta: sesión invalidada y filas de dominio borradas en cascada.
3. Registrar aquí la evidencia de esos pasos manuales.
4. Las pruebas automatizadas de la lista de 28 casos quedan programadas para la **Fase 5**; no se han escrito ni ejecutado aún, conforme al plan por fases.

---

## 7. Registro de bloqueo de fases

- **Fase 1:** implementada y verificada en local; E2E con Supabase real pendiente.
- **Fases 2–5:** no forman parte de esta verificación de Fase 1; requieren autorización explícita del usuario.

---

## 9. Alcance ejecutado y endurecido: Fase 2 (Catálogo IGDB, Búsqueda y Traducción)

### Estado del código (Bloque 4)
- [x] Adaptador servidor **IGDB API v4** (`src/lib/igdb/client.ts` y `types.ts`) con OAuth2 Twitch cacheado en servidor.
- [x] Adaptador servidor **`TranslationProvider` (DeepL)** (`src/lib/translate/deepl.ts` y `types.ts`) con *fallback* limpio a inglés sin contaminar caché.
- [x] Servicio de catálogo canónico (`src/modules/catalog/service.ts` y `types.ts`): conciliación Obra/Edición, alias ES/Latam/EN y linaje *parent/child*.
- [x] Vistas bilingües de **Buscador** (`src/app/[locale]/search/page.tsx`) y **Ficha canónica** (`src/app/[locale]/games/[slug]/page.tsx`).
- [x] Migración SQL **`supabase/migrations/0004_catalog_search_rpc.sql`**: función RPC `search_games_catalog(search_query, max_results)` que aprovecha FTS (`search_vector`) y `pg_trgm` sobre títulos y alias.

### Endurecimientos aplicados en esta pasada (2026-12-27)
1. **Resiliencia y sanitización IGDB (`src/lib/igdb/client.ts`):**
   - Renovación automática de token OAuth2 ante `401` (un reintento) y *backoff*/reintento acotado ante `429` respetando `Retry-After` (máx. 2000 ms).
   - Sanitización de consultas Apicalypse (`\`, `"`, `;` y caracteres de control) y guarda explícita de ejecución solo en servidor.
2. **Seguridad y precisión en búsqueda local (`supabase/migrations/0004_catalog_search_rpc.sql` + `src/modules/catalog/service.ts`):**
   - Eliminada la concatenación de entrada de usuario en filtros PostgREST `.or(...)` (susceptible a romper sintaxis con `,`, `(`, `)`, `{`, `}`).
   - Añadida RPC parametrizada `search_games_catalog` con `security invoker` (FTS + `pg_trgm`) y *fallback* seguro con `.ilike` escapado (`escapeLikePattern`) si `0004` aún no se aplicó.
3. **Integridad del catálogo y linaje (`src/modules/catalog/service.ts` + `types.ts`):**
   - Inserción ordenada de lotes IGDB (`main`/`remake` antes que `dlc`) y segunda pasada para enlazar `parent_game_id`.
   - Manejo de conflicto `23505` en `slug` añadiendo sufijo `-${igdbId}` y fusión de alias `es-ES` sin sobrescribir `localized_title` ni `synopsis`.
   - Comprobación y registro en servidor (`console.error`) de errores en `games`, `game_localizations`, `game_editions` e IGDB.
   - Nuevo valor `synopsisStatus: "english"` cuando `locale === "en"` (antes devolvía `"spanish"` por error).

### Verificaciones ejecutadas y bloqueos (2026-12-27)

| Comprobación | Comando / método | Resultado |
| :--- | :--- | :--- |
| Node.js / npm | `node -v` / `npm.cmd -v` | ✅ Node.js `v26.15.1` LTS y npm `11.21.3` instalados |
| Dependencias | `npm.cmd ci --no-audit --no-fund` | ✅ Exit 0 (`335` paquetes en 21 s) |
| TypeScript | `npm.cmd run typecheck` (`tsc --noEmit`) | ✅ Exit 0, sin errores |
| Linter | `npm.cmd run lint` (`eslint .`) | ✅ Exit 0, sin errores |
| Build de producción | `npm.cmd run build` (`next build`, Next.js `15.5.29`) | ✅ Exit 0; compilado en 8.4 s; 15/15 páginas generadas incluyendo `/es/search`, `/en/search`, `/[locale]/games/[slug]` y `/manifest.webmanifest` |
| Secretos en bundle cliente | `Select-String` sobre `.next/static/**/*.{js,mjs,css}` | ✅ 0 coincidencias de `SUPABASE_SERVICE_ROLE_KEY`, `TWITCH_CLIENT_SECRET`, `TWITCH_CLIENT_ID`, `STEAM_API_KEY`, `DEEPL_API_KEY` |
| Paridad diccionarios i18n | Script Python sobre `messages/es.json` y `messages/en.json` | ✅ 99 claves en ambos, sin diferencias |
| Secretos e imports en cliente | `Select-String` con `-LiteralPath` sobre los 30 archivos `src/**/*.{ts,tsx}` (4 componentes cliente) | ✅ Sin imports de servidor ni variables privadas en cliente, sin secretos literales |
| E2E Supabase + IGDB + DeepL | Pruebas manuales / reales | ⏸️ **Pendiente:** sin `.env.local` ni credenciales reales |

### Pendiente para autorizar el avance
- Confirmar explícitamente si deseas iniciar la **Fase 3** (Biblioteca personal, sincronización Steam `/api/sync/steam`, importación asistida PSN/Xbox y diario de *playthroughs*/sesiones).
- (Opcional) Configurar `.env.local` y aplicar `0001`–`0004` en un proyecto Supabase de pruebas para validar manualmente los flujos E2E de las Fases 1 y 2.

---

## 8. Resolución de hallazgos residuales (segunda pasada de auditoría)

| Hallazgo | Resolución | Evidencia |
| :--- | :--- | :--- |
| E2E con Supabase real pendiente | **Bloqueado por entorno:** no hay credenciales `.env.local`, ni CLI/Docker/psql disponibles en la máquina | Pendiente de ejecución manual por el usuario; checklist en la Sección 6 |
| 404 sin `lang`/localización | Añadido `[locale]/not-found.tsx` localizado, ruta catch-all `[...missing]` y layout raíz con `lang` desde cabecera `x-gamenjoy-locale` fijada por middleware; cabecera `Content-Language` y restauración de `document.documentElement.lang` tras hidratación | Verificado `404` con contenido ES/EN y cabecera de idioma; el shell inicial de Next para 404 no conserva `lang`, se corrige al hidratar |
| Política de auto-borrado de `profiles` | Eliminada `"Users can delete their own profile"` en `0002_phase1_hardening.sql`; el borrado queda reservado a `DELETE /api/account` con cascada desde `auth.users` | Migración actualizada |
| Carrera en unicidad de `@handle` | Unicidad garantizada por `UNIQUE(handle)` + comprobación previa en cliente y mapeo de error de BD a `handleTaken`; no se puede duplicar handle aunque haya carrera | Código `AuthForm.tsx` + constraint SQL; prueba de concurrencia pendiente Fase 5 |
| Storage sin buckets/políticas | Nueva migración `0003_storage_avatars.sql`: bucket `avatars` (público, 5 MB, PNG/JPEG/WebP) y políticas RLS de lectura pública y escritura solo en carpeta `{user_id}/` | Migración creada; pendiente aplicar en Supabase real |
| Pruebas automatizadas/HTML5 | Programadas para la Fase 5 según el plan aprobado; no se ejecutan en Fase 1 | Lista confirmada de 28 pruebas en `06-plan.md` Sección 6 |
| Build dependiente de entorno en build-time | Layout raíz y layout `[locale]` dinámicos (`headers()` / `force-dynamic`); las páginas dejan de prerenderizarse con «Supabase no configurado» | Build sin artefactos HTML estáticos de configuración |
| Cambios sin commitear | Se recomienda commit de cierre de Fase 1 tras esta verificación | Ver historial Git |
