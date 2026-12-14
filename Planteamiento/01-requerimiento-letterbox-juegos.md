## Requerimiento
Desarrollar el MVP de una plataforma web (con diseño Mobile-First / PWA) tipo "Letterboxd de los videojuegos" enfocada inicialmente al público hispanohablante. Debe combinar tres pilares:
1. Automatización sin fricción (sincronización de bibliotecas y horas jugadas desde Steam, PSN y Xbox, además de registro manual).
2. Componente social e identidad (perfiles con Top 4 juegos favoritos, listas, reseñas con control de spoilers, puntuación de 0.5 a 5.0 estrellas y tarjetas compartibles).
3. Localización nativa en español (títulos en España/Latam, sinopsis y metadatos).

## Criterios de aceptación
- El catálogo evita duplicados separando el concepto abstracto del juego (juego base, remake) de sus ediciones/plataformas (Steam, PS5, DLCs).
- Un usuario puede importar su biblioteca externa o registrar un juego manualmente sin duplicar fichas en su perfil.
- Un usuario puede registrar múltiples partidas (playthroughs) de un mismo juego y sesiones diarias.
- El sistema permite buscar juegos, ver su ficha, puntuarlos, escribir reseñas con alerta de spoilers y configurar un perfil público con 4 favoritos.

## Fuera de alcance
- Apps móviles nativas compiladas en tiendas (iOS App Store / Google Play) para este MVP; nos limitamos a web responsive / PWA.
- Pasarelas de pago o suscripciones Pro activas en esta primera fase.
- Integración automática directa con Nintendo Switch (quedará para fases posteriores o entrada asistida).

## Entregables
- En este turno: Únicamente el documento de análisis (`02-analisis.md`) y las preguntas clarificadoras, junto con `fuentes.md` si citas documentación externa.
- No escribas código ni propongas roles todavía.

## Contexto
- Sistema: Proyecto nuevo desde cero (greenfield), repositorio vacío.
- Tecnologías: No están cerradas como condición de entrada; necesito que las recomiendes y justifiques en el análisis (tengo en mente un stack web moderno con base de datos relacional y API externa de videojuegos como IGDB, pero estoy abierto a tu criterio técnico).
- Restricciones: Presupuesto de infraestructura cercano a 0 € para el lanzamiento (capas gratuitas). No incluir claves de API ni secretos en el código.

## Sobre mí
Mi nivel es principiante.

## Nivel de solución
Intermedio.

## Formato de respuesta
Detallada y estructurada en Markdown limpio para guardarlo directamente en `02-analisis.md`.

## Qué te pido ahora
Analiza el requerimiento en profundidad (requisitos funcionales y no funcionales, alcance/exclusiones, restricciones, riesgos, alternativas tecnológicas recomendadas y criterios de aceptación comprobables).

**Reglas estrictas para este turno:**
1. Si te falta información crítica o encuentras alguna ambigüedad técnica o de negocio, formula preguntas clarificadoras antes de decidir por tu cuenta.
2. Etiqueta cada afirmación de tu análisis como **hecho** (procede del contexto entregado), **inferencia** (se deduce de él) o **supuesto** (pendiente de validación).
3. No propongas roles, ni plan de implementación, ni código en esta respuesta.

---

## Ampliación y decisiones cerradas (Paso 2)

> Nota de trazabilidad: el requerimiento original se conserva íntegro arriba. Las siguientes decisiones se cerraron con el solicitante durante el Paso 2 y actualizan el alcance del MVP según `Planteamiento/02-analisis.md` (sección 9).

- **Sincronización de bibliotecas:** la sincronización automática real será únicamente para **Steam** (Steam Web API, perfil público de detalles de juego). **PSN y Xbox** pasan a **importación asistida/manual** en el MVP; queda prohibido usar *scrapers* o conectores no oficiales de PSN/Xbox.
- **Interfaz e internacionalización:** la UI será bilingüe **español / inglés** (selector de idioma), manteniendo el español como idioma principal de lanzamiento.
- **Localización del catálogo:** se prioriza la accesibilidad mostrando un título principal reconocible y alias regionales **España / Latam** buscables sin exigir configuración regional previa.
- **Sinopsis sin español:** se traducirán automáticamente mediante una API de traducción y se almacenarán en caché en la base de datos para no repetir llamadas. El proveedor concreto queda pendiente de cerrar en el Paso 6.
- **Alcance social:** además de perfiles públicos, listas y reseñas, el MVP incluye **seguimiento entre usuarios (seguir/seguidores)** y ***feed* de actividad** de las cuentas seguidas.
- **Tarjetas compartibles:** se incluyen **ambas**: tarjeta de reseña individual y tarjeta del **Top 4** del perfil, generadas bajo demanda.
- **Stack tecnológico (cerrado en el Paso 2):** Next.js (App Router) + TypeScript + Tailwind CSS; Supabase (PostgreSQL con FTS/`pg_trgm`, Auth y Storage); IGDB API v4 (vía Twitch Developer); `next/og` / `satori` para tarjetas compartibles.
- **Monetización futura e IGDB:** el MVP no tendrá pagos ni suscripciones Pro; antes de activar monetización se tramitará el *commercial partnership* con IGDB (`partner@igdb.com`) y se garantizará la atribución visible a `IGDB.com`.
- **Fuera de alcance confirmado:** Nintendo Switch automático, pagos/Pro y apps nativas en tiendas.


