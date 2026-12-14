# AGENTS.md — Directrices del Proyecto Gamenjoy

Este archivo dirige el comportamiento de cualquier agente de IA que trabaje en este repositorio. Toda decisión y avance debe respetar la metodología definida en [ssot/reflexiones-v3.md](ssot/reflexiones-v3.md) (*La Biblia del Prompt*).

---

## 1. Metodología y Flujo Obligatorio (8 Pasos)

Los documentos de planteamiento se alojan en `Planteamiento/` y el registro acumulativo de referencias en `fuentes.md` (en la raíz):

| Paso | Descripción | Ubicación | Estado actual |
| :--- | :--- | :--- | :--- |
| 1 | Requerimiento y contexto | `Planteamiento/01-requerimiento-letterbox-juegos.md` | Completado |
| 2 | Análisis validado (hechos) | `Planteamiento/02-analisis.md` | Completado |
| 3 | Roles y justificación | `Planteamiento/03-roles.md` | Completado |
| 4 | Pausa: Auditoría cruzada de roles | `Planteamiento/04-auditoria.md` | Completado (Favorable) |
| 5 | Activación de roles | `Planteamiento/05-asignacion-roles.md` | Completado |
| 6 | Plan de solución (aprobación humana) | `Planteamiento/06-plan.md` | Aprobado (Fase 1 autorizada) |
| **7** | **Implementación incremental y verificación** | `Planteamiento/07-verificacion.md` | **En curso (Fase 1)** |
| 8 | Pausa: Retrospectiva | `Planteamiento/08-retrospectiva.md` | Pendiente |

### Reglas de avance entre pasos
- **No saltarse pasos:** Ninguna implementación de código comienza antes de completar los pasos 4, 5 y 6 y contar con la **aprobación explícita del usuario** sobre `Planteamiento/06-plan.md`.
- **Auditoría cruzada (Paso 4):** Debe ejecutarse con un segundo agente o sesión limpia sin el historial previo, evaluando `Planteamiento/03-roles.md` y `fuentes.md` contra la lista de control de `ssot/reflexiones-v3.md` (máximo 3 rondas).
- **Fuentes verificables:** Toda documentación externa citada debe añadirse a `fuentes.md` en formato tabla y comprobarse antes de darla por válida.

---

## 2. Perfil, Nivel y Restricciones No Negociables

- **Nivel del solicitante:** Principiante.
- **Nivel de solución esperado:** **Intermedio** (validación de entradas, manejo explícito de errores, código modular y claro; evitar sobreingeniería enterprise o abstracciones innecesarias).
- **Presupuesto:** Cercano a **0 €** en lanzamiento (operar dentro de capas gratuitas).
- **Seguridad y secretos:** Prohibido incluir claves de API, tokens o credenciales en el código fuente o exponerlos en el cliente. Usar variables de entorno en servidor y mantener `.env.example` sin valores reales.
- **Stack tecnológico cerrado:**
  - **Frontend / Web / PWA:** Next.js (App Router) + TypeScript + Tailwind CSS (despliegue en capa gratuita de Vercel o Cloudflare Pages).
  - **Base de datos / Auth / Storage:** Supabase (PostgreSQL gestionado con FTS/`pg_trgm` y RLS, Auth y Storage en capa gratuita).
  - **Catálogo externo:** IGDB API v4 (vía Twitch Developer).
  - **Tarjetas compartibles:** `next/og` / `satori` bajo demanda (reseña individual y Top 4).
  - **Internacionalización:** UI bilingüe (**español** e **inglés**) y localización nativa de catálogo en español (España/Latam con alias accesibles + traducción automática cacheada de sinopsis).

---

## 3. Decisiones de Alcance y Licenciamiento

- **Sincronización automática (MVP):** Solo **Steam** (Steam Web API `GetOwnedGames`, validando visibilidad pública). **PSN y Xbox** van mediante importación asistida/manual; **prohibido** usar scrapers o conectores no oficiales de PSN/Xbox.
- **Nintendo Switch, pagos/Pro y apps nativas:** Fuera de alcance en el MVP.
- **Monetización futura y IGDB:** En el MVP sin monetización se usan términos no comerciales de Twitch/IGDB; **antes de activar pagos o suscripciones Pro**, se debe tramitar el *commercial partnership* (`partner@igdb.com`) y garantizar atribución visible a `IGDB.com`.

---

## 4. Directivas de Implementación y Pruebas (Pasos 6 y 7)

- **Confirmación previa de pruebas:** Antes de escribir o ejecutar tests, presentar al usuario la lista concreta de pruebas propuestas (qué verifica cada caso y en qué condiciones) y esperar su confirmación explícita.
- **Más allá del camino feliz:** Incluir validación de invariantes (no duplicación de juegos/ediciones, rangos de puntuación `0.5`–`5.0` en pasos de `0.5`), recuperación ante fallos transitorios de red/APIs, comprobación de ausencia de secretos en el *bundle* cliente y validadores formales (TypeScript, linter, HTML/manifiesto PWA).
- **Si algo falla:** Analizar la causa raíz con evidencia completa antes de emitir parches.
