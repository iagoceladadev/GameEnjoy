# Paso 4: Auditoría Cruzada de Roles

> **Auditor:** Agente independiente en sesión limpia (`Auditor Independiente de Roles`, sin historial previo de la conversación principal).  
> **Documentos evaluados:** `Planteamiento/03-roles.md`, `fuentes.md`, `Planteamiento/02-analisis.md`, `Planteamiento/01-requerimiento-letterbox-juegos.md` y `ssot/reflexiones-v3.md`.

---

## 1. Lista de Control de 7 Puntos (`ssot/reflexiones-v3.md`)

- [x] **Cada rol tiene una justificación clara.**  
  Los 4 roles documentan los 6 campos exigidos (`Quién es`, `Qué sabe`, `Responsabilidad`, `Límites`, `Entregable`, `Justificación`). Cada justificación identifica un riesgo o requisito único (integridad relacional/RLS, integraciones/secretos/cuotas, UI Mobile-First/PWA/i18n/`next/og`, y QA/validación independiente).

- [x] **Los roles cubren el dominio y la tecnología necesarios.**  
  Cubren todos los requisitos funcionales (`RF-01` a `RF-07`), no funcionales (`RNF-01` a `RNF-06`) y riesgos críticos de `02-analisis.md`: modelo canónico Obra vs. Edición/Plataforma, Steam sync + PSN/Xbox asistido, traducción automática cacheada, i18n ES/EN y alias España/Latam, PWA/Mobile-First, tarjetas compartibles `next/og`, perfil/Top 4/listas/spoilers/seguimiento/feed, RLS y protección de secretos. *(Ver observaciones menores para Paso 5/6 en la sección 2).*

- [x] **No falta ningún rol importante.**  
  La combinación de Arquitecto de Datos/Dominio (PostgreSQL/Supabase), Especialista en Integraciones y Secretos, Desarrollador Frontend Mobile-First/PWA/i18n y QA cubre todo el ciclo técnico del MVP. Añadir roles adicionales (DevOps dedicado, diseñador UI independiente, etc.) sería sobreingeniería para un nivel Intermedio y presupuesto ~0 €.

- [x] **No sobra ningún rol.**  
  No hay solapamientos ni roles decorativos: eliminar cualquiera de los 4 dejaría sin dueño un área crítica (esquema/RLS, conectores de servidor/secretos, interfaz/PWA/OG o verificación independiente).

- [x] **Ningún rol contradice a otro.**  
  Los límites (`Límites`) están bien delimitados entre capas: Rol 1 no implementa conectores HTTP ni UI; Rol 2 no altera el esquema SQL ni hace scraping de PSN/Xbox; Rol 3 no llama a APIs con secretos desde el navegador ni modifica el modelo de datos; Rol 4 no introduce frameworks de testing pesados ni aprueba sin evidencia.

- [x] **El nivel de los roles encaja con el nivel de solución esperado.**  
  Encaja con un solicitante principiante, solución de nivel **Intermedio** y presupuesto **~0 €**: evita microservicios, bases de datos extra o infraestructura compleja, priorizando validación de entradas, manejo explícito de errores, código modular, RLS y capas gratuitas gestionadas.

- [x] **Las fuentes existen y dicen lo que se les atribuye.**  
  Verificadas las 9 entradas de `fuentes.md` mediante búsqueda web:
  - `igdb.com/api` y `api-docs.igdb.com`: existen y confirman uso no comercial gratuito, *commercial partnership* (`partner@igdb.com`) antes de monetizar, atribución a `IGDB.com`, permiso de caché/dumps 24 h, OAuth2 `client_credentials` con Twitch y consultas Apicalypse.
  - `rawg.io/apidocs`: existe y confirma el límite gratuito de 20.000 req/mes con atribución obligatoria y salto a plan Business (\$149/mes). *(Nota: los detalles finos de MAU/vistas y prohibición de clones residen en sus Términos de Uso enlazados, aunque RAWG ya está descartada).*
  - `nextjs.org/.../opengraph-image` y `.../progressive-web-apps`: existen y confirman `ImageResponse` (`next/og`), `app/manifest.ts` (`MetadataRoute.Manifest`) e iconos.
  - `supabase.com/docs/guides/database/full-text-search`, `.../auth` y `.../storage`: existen y confirman `to_tsvector`/GIN/`pg_trgm`, `auth.uid()` con JWT y políticas RLS en `storage.objects`.
  - `developer.valvesoftware.com/wiki/Steam_Web_API`: existe y confirma `IPlayerService/GetOwnedGames` (`appid`, `playtime_forever`, `include_appinfo`, `include_played_free_games`), `ISteamUser/GetPlayerSummaries` y la restricción por privacidad del perfil de Steam.

---

## 2. Hallazgos y Riesgos Abiertos (a trasladar a Pasos 5 y 6)

Aunque no invalidan el Paso 3, se incorporarán explícitamente al activar los roles (**Paso 5**) y diseñar el plan (**Paso 6**):

1. **Pruebas adversariales y validadores formales (`AGENTS.md` / `ssot/reflexiones-v3.md`):** En el Paso 5 conviene explicitar que el Rol 4 también verificará la **recuperación ante fallos transitorios de red/APIs** (IGDB, Steam, traducción) y el paso de **validadores formales** (TypeScript, linter, manifiesto PWA/HTML).
2. **Eliminación de cuenta y consentimiento (`RNF-05`):** Asignar explícitamente en el Paso 5 el flujo de eliminación de cuenta (Rol 1 para borrado/integridad en Supabase Auth/BD y Rol 3 para el flujo en ajustes de perfil).
3. **Proveedor concreto de traducción y atribución a `IGDB.com`:** En el Paso 5/6 concretar qué API gratuita de traducción se usará (p. ej. DeepL API Free o alternativa sin coste) y asignar explícitamente al Rol 3 la atribución visible a `IGDB.com`.

---

## 3. Veredicto

**VEREDICTO: FAVORABLE**

Se cumplen los 7 puntos de la lista de control de `ssot/reflexiones-v3.md`. No es necesario volver al Paso 3; se habilita el avance al **Paso 5 (`Planteamiento/05-asignacion-roles.md`)**.
