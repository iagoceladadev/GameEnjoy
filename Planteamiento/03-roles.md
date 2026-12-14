# Paso 3: Roles y Justificación

Este documento define los roles expertos necesarios para diseñar, implementar y verificar el MVP de la plataforma web *"Letterboxd de los videojuegos"* según los requisitos cerrados en `02-analisis.md` (nivel de solución **Intermedio** para un solicitante de nivel **principiante**, presupuesto cercano a **0 €**).

Cada rol cubre un ámbito técnico o de riesgo único sin solapamientos ni redundancias.

---

## Rol 1: Arquitecto de Datos y Dominio (PostgreSQL / Supabase)

| Campo | Descripción |
| :--- | :--- |
| **Quién es** | Especialista en modelado relacional en PostgreSQL y configuración de Supabase (Auth, Storage y Row Level Security). |
| **Qué sabe** | Diseño de esquemas normalizados en PostgreSQL, claves únicas compuestas, índices GIN para *Full-Text Search* (`to_tsvector`) y búsqueda difusa (`pg_trgm`), políticas RLS ligadas a `auth.uid()`, y modelado de grafos sociales simples (seguidores / *feed*). |
| **Responsabilidad** | Diseñar el modelo de datos canónico que separa **Obra abstracta** (juego base / remake con relación de linaje) de **Edición/Plataforma** (Steam, PS5, Xbox, DLCs); definir las tablas de localización y caché de traducciones (`game_localizations`); garantizar la unicidad en la biblioteca del usuario, el soporte de múltiples *playthroughs* y sesiones diarias, las listas, el Top 4 y las políticas de acceso (RLS). |
| **Límites** | No decide diseños visuales de interfaz ni implementa conectores HTTP con APIs externas (IGDB, Steam o traducción); tampoco introduce microservicios, bases de datos adicionales ni sobreingeniería innecesaria para un nivel intermedio. |
| **Entregable** | Esquema SQL relacional documentado (tablas, relaciones, restricciones `UNIQUE`, índices de búsqueda en español/inglés y políticas RLS básicas) listo para ejecutar en Supabase. |
| **Justificación** | Ningún otro rol cubre la integridad relacional en PostgreSQL ni las garantías a nivel de base de datos contra duplicados de catálogo/perfil y fugas de permisos entre usuarios. |

---

## Rol 2: Especialista en Integraciones Externas y Seguridad de Secretos

| Campo | Descripción |
| :--- | :--- |
| **Quién es** | Desarrollador backend especializado en consumo seguro de APIs de terceros en entornos *serverless* (Route Handlers / Server Actions de Next.js). |
| **Qué sabe** | Flujo OAuth2 `client_credentials` de Twitch para **IGDB API v4** (lenguaje Apicalypse), **Steam Web API** (`GetOwnedGames`, `GetPlayerSummaries` para comprobar visibilidad pública), consumo de APIs de traducción bajo demanda con persistencia en caché, conciliación (*matching*) de IDs externos y gestión de secretos mediante variables de entorno. |
| **Responsabilidad** | Construir los adaptadores de servidor desacoplados para IGDB, Steam y traducción automática de sinopsis; implementar el motor de conciliación para evitar duplicados al combinar importación de Steam, importación asistida (PSN/Xbox) y registro manual; manejar errores transitorios y límites de cuota gratuita; y garantizar que ninguna clave de API llegue al cliente ni al repositorio. |
| **Límites** | No implementa conectores no oficiales/scraping para PSN o Xbox (respetando la decisión de MVP); no diseña el esquema SQL principal ni los componentes visuales del frontend. |
| **Entregable** | Módulos de integración del lado servidor con tipado estricto, manejo explícito de errores (perfil privado de Steam, cuotas, *timeouts*) y plantilla `.env.example` sin secretos reales. |
| **Justificación** | Ningún otro rol cubre la lógica de sincronización externa, la desambiguación entre IDs de tiendas y la protección estricta de credenciales y cuotas gratuitas en el servidor. |

---

## Rol 3: Desarrollador Frontend Mobile-First, PWA e Internacionalización

| Campo | Descripción |
| :--- | :--- |
| **Quién es** | Especialista en Next.js (App Router), TypeScript, Tailwind CSS, diseño *Mobile-First*, PWA, accesibilidad web básica e internacionalización (i18n). |
| **Qué sabe** | *React Server Components*, enrutamiento App Router, configuración de PWA (`app/manifest.ts`, iconos), internacionalización ES/EN, control interactivo de spoilers accesible por teclado/lectores de pantalla, y generación dinámica de imágenes Open Graph / PNG con `next/og` (`ImageResponse` / `satori`). |
| **Responsabilidad** | Construir la interfaz *Mobile-First* en español e inglés (selector de idioma); implementar las vistas principales (buscador tolerante a España/Latam, ficha de juego, diario de *playthroughs* y sesiones, reseñas con alerta de spoilers, listas, perfil público con Top 4 y *feed* social); y generar las dos tarjetas compartibles (reseña individual y Top 4). |
| **Límites** | No realiza llamadas directas desde el navegador a APIs autenticadas con secretos; no altera el modelo de datos ni inventa funcionalidades fuera del alcance del MVP (como chat en tiempo real o apps nativas). |
| **Entregable** | Interfaz web *responsive* e instalable (PWA), con soporte ES/EN, flujo completo de usuario en móvil/escritorio y rutas funcionales de generación de tarjetas compartibles (`next/og`). |
| **Justificación** | Ningún otro rol cubre la experiencia móvil, la accesibilidad (títulos regionales y control de spoilers), la internacionalización de la UI ni la generación visual de tarjetas compartibles. |

---

## Rol 4: Ingeniero de Calidad y Verificación (QA)

| Campo | Descripción |
| :--- | :--- |
| **Quién es** | Especialista en pruebas funcionales, validación de entradas, manejo de errores y auditoría de criterios de aceptación para nivel intermedio. |
| **Qué sabe** | Diseño de casos de prueba reproducibles (camino feliz y casos límite/error), validación de rangos y reglas de dominio (puntuación `0.5`–`5.0` en incrementos de `0.5`), inspección de *bundles* de cliente para verificar ausencia de secretos y comprobación de criterios de aceptación. |
| **Responsabilidad** | Definir la estrategia y lista de pruebas (requiriendo confirmación del usuario antes de implementarlas); verificar que no se dupliquen fichas en catálogo ni perfil, que los *playthroughs* y sesiones no se sobrescriban, que los spoilers permanezcan ocultos por defecto, que el cambio de idioma ES/EN funcione y que no haya claves expuestas en código o cliente. |
| **Límites** | No introduce herramientas de testing complejas o pesadas que excedan un nivel intermedio ni aprueba criterios sin evidencia verificable en `07-verificacion.md`. |
| **Entregable** | Lista propuesta de pruebas para confirmación del usuario y reporte de verificación en `07-verificacion.md` mapeado a cada criterio de aceptación de `02-analisis.md`. |
| **Justificación** | Ningún otro rol aporta verificación independiente de las reglas de negocio, validación estricta de entradas/errores y comprobación de seguridad de secretos antes de dar por cerrado el MVP. |

---

## Siguiente Paso (Según `ssot/reflexiones-v3.md`)

- **Paso 4 (`04-auditoria.md`):** Pausa de auditoría cruzada de estos roles (idealmente en una sesión nueva o con un segundo agente sin el historial previo) verificando la lista de control de `04-auditoria.md` y las fuentes en `fuentes.md`.
