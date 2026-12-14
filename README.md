# Gamenjoy

Plataforma web **Mobile-First / PWA** tipo *"Letterboxd de los videojuegos"*, orientada inicialmente al público hispanohablante y con interfaz bilingüe (**español / inglés**).

---

## Pilares del MVP

1. **Automatización sin fricción:** Sincronización automática de biblioteca y horas jugadas desde **Steam**, junto con importación asistida/manual para **PSN y Xbox** y registro manual sin duplicados en el perfil.
2. **Componente social e identidad:** Perfiles públicos con **Top 4** favoritos, listas personalizadas, reseñas con **alerta de spoilers**, puntuación de **0.5 a 5.0 estrellas**, seguimiento entre usuarios con *feed* de actividad y **tarjetas compartibles** (reseña individual y Top 4).
3. **Localización nativa en español:** Títulos con variantes España/Latam priorizando la accesibilidad, sinopsis en español (con traducción automática cacheada cuando falte) y metadatos localizados.

---

## Stack Tecnológico

- **Frontend y PWA:** Next.js (App Router), TypeScript, Tailwind CSS (`next/og` para tarjetas compartibles).
- **Backend / BaaS / Base de Datos:** Supabase (PostgreSQL con Full-Text Search y RLS, Supabase Auth y Storage).
- **APIs externas:** IGDB API v4 (catálogo), Steam Web API (sincronización) y API de traducción bajo demanda con caché en PostgreSQL.
- **Infraestructura:** Capas gratuitas (presupuesto ~0 € en lanzamiento).

---

## Estructura del Repositorio

```text
Gamenjoy/
├── AGENTS.md                              # Directrices de trabajo para agentes de IA
├── README.md                              # Descripción general del proyecto
├── fuentes.md                             # Registro de documentación externa verificada
├── .env.example                           # Plantilla de variables de entorno sin secretos
├── package.json                           # Dependencias y scripts (dev, build, lint, typecheck)
├── messages/                              # Diccionarios i18n (es.json / en.json)
├── public/icons/                          # Iconos PWA (192x192 y 512x512)
├── src/                                   # Código Next.js (app, components, lib, modules)
├── supabase/migrations/                   # Migraciones SQL (esquema, RLS y hardening)
├── Planteamiento/                         # Documentación metodológica (pasos 1–8)
│   ├── 01-requerimiento-letterbox-juegos.md
│   ├── 02-analisis.md
│   ├── 03-roles.md
│   ├── 04-auditoria.md
│   ├── 05-asignacion-roles.md
│   ├── 06-plan.md
│   └── 07-verificacion.md
└── ssot/
    └── reflexiones-v3.md                  # Metodología de 8 pasos (La Biblia del Prompt)
```

---

## Estado Actual y Siguiente Paso

El proyecto sigue el flujo de 8 pasos definido en [ssot/reflexiones-v3.md](ssot/reflexiones-v3.md):

- [x] **Paso 1:** Requerimiento y contexto ([Planteamiento/01-requerimiento-letterbox-juegos.md](Planteamiento/01-requerimiento-letterbox-juegos.md))
- [x] **Paso 2:** Análisis validado ([Planteamiento/02-analisis.md](Planteamiento/02-analisis.md))
- [x] **Paso 3:** Roles y justificación ([Planteamiento/03-roles.md](Planteamiento/03-roles.md))
- [x] **Paso 4:** Auditoría cruzada de roles ([Planteamiento/04-auditoria.md](Planteamiento/04-auditoria.md)) — Favorable
- [x] **Paso 5:** Activación de roles ([Planteamiento/05-asignacion-roles.md](Planteamiento/05-asignacion-roles.md))
- [x] **Paso 6:** Plan de solución y aprobación humana ([Planteamiento/06-plan.md](Planteamiento/06-plan.md)) — Fase 1 aprobada
- [ ] **Paso 7 (En curso — Fase 1):** Implementación y verificación ([Planteamiento/07-verificacion.md](Planteamiento/07-verificacion.md)) — Fase 1 implementada, evidencias registradas y verificación E2E con Supabase pendiente
- [ ] **Paso 8:** Retrospectiva (`Planteamiento/08-retrospectiva.md`)
