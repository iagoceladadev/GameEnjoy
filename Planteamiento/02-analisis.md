# Análisis del Requerimiento: Plataforma Web "Letterboxd de los Videojuegos" (MVP)

> **Nota metodológica:** Cada afirmación de este documento está etiquetada según su origen:
> - **[Hecho]:** Procede directamente del documento de requerimiento (`01-requerimiento-letterbox-juegos.md`).
> - **[Inferencia]:** Se deduce lógicamente a partir de los hechos y el contexto entregado.
> - **[Supuesto]:** Hipótesis técnica o de negocio pendiente de validación con el cliente o con pruebas de concepto.

---

## 1. Resumen Ejecutivo y Contexto

- **[Hecho]** El proyecto es un desarrollo nuevo desde cero (*greenfield*) en un repositorio actualmente vacío.
- **[Hecho]** El objetivo es construir el MVP de una plataforma web con diseño *Mobile-First* / PWA tipo "Letterboxd de los videojuegos", orientada inicialmente al público hispanohablante.
- **[Hecho]** El producto se apoya en tres pilares: (1) automatización sin fricción (sincronización de bibliotecas y horas jugadas desde Steam, PSN y Xbox, además de registro manual), (2) componente social e identidad (Top 4 favoritos, listas, reseñas con control de spoilers, puntuación de 0.5 a 5.0 estrellas y tarjetas compartibles) y (3) localización nativa en español (títulos en España/Latam, sinopsis y metadatos).
- **[Hecho]** El presupuesto de infraestructura para el lanzamiento debe ser cercano a 0 € (capas gratuitas) y no se deben incluir claves de API ni secretos en el código.
- **[Hecho]** El perfil técnico del solicitante es **principiante** y el nivel de solución deseado es **Intermedio**.
- **[Inferencia]** Dado que el presupuesto es cercano a 0 €, el nivel del solicitante es principiante y la solución esperada es intermedia, la arquitectura debe evitar infraestructura compleja de mantener, priorizar soluciones gestionadas bien documentadas (p. ej. Next.js + Supabase) y mantener un código modular y claro sin sobreingeniería.

---

## 2. Alcance y Exclusiones

### 2.1 Dentro del alcance (MVP)
- **[Hecho]** Aplicación web *responsive* con capacidades PWA (*Mobile-First*).
- **[Hecho]** Catálogo de videojuegos sin duplicados, separando el concepto abstracto del juego (juego base, remake) de sus ediciones/plataformas (Steam, PS5, DLCs).
- **[Hecho]** Sincronización automática de bibliotecas y horas jugadas desde **Steam** en la v1, dejando **PSN y Xbox** con importación asistida/manual en el MVP hasta validar una vía oficial/segura.
- **[Hecho]** Gestión de biblioteca personal sin duplicar fichas en el perfil al importar o registrar manualmente.
- **[Hecho]** Registro de múltiples partidas (*playthroughs*) por juego y sesiones diarias.
- **[Hecho]** Búsqueda de juegos, visualización de ficha, puntuación de 0.5 a 5.0 estrellas, reseñas con alerta/control de spoilers, listas, tarjetas compartibles (de reseña individual y de Top 4), perfil público con Top 4 juegos favoritos, y sistema de seguimiento entre usuarios con *feed* de actividad.
- **[Hecho]** Localización nativa en español (títulos España/Latam priorizando accesibilidad, sinopsis con traducción automática por API cuando falte en español, y metadatos) e interfaz de usuario con soporte adicional en **inglés** para proyección internacional.

### 2.2 Fuera de alcance (Explícito)
- **[Hecho]** Aplicaciones móviles nativas compiladas en tiendas (iOS App Store / Google Play) para esta fase.
- **[Hecho]** Pasarelas de pago o suscripciones Pro activas en esta primera fase.
- **[Hecho]** Integración automática directa con Nintendo Switch (pospuesta para fases posteriores o entrada asistida).
- **[Inferencia]** Funciones sociales avanzadas no mencionadas (p. ej., mensajería privada en tiempo real, foros, streaming o moderación automatizada por IA) quedan fuera del MVP salvo que se especifiquen.

---

## 3. Requisitos Funcionales (RF)

### RF-01: Catálogo Canónico y Modelo Juego / Edición
- **[Hecho]** El sistema debe separar el concepto abstracto del juego (p. ej., juego base, remake) de sus ediciones, plataformas y contenidos descargables (Steam, PS5, DLCs) para evitar duplicados.
- **[Inferencia]** Cada ficha abstracta ("Obra/Juego") debe mantener una relación 1:N con sus "Ediciones/Lanzamientos" por plataforma o tienda, y las reseñas/puntuaciones generales deben poder asociarse a la obra abstracta mientras que la biblioteca y las horas jugadas se vinculan a la edición/plataforma específica (o se consolidan en la vista del juego).
- **[Supuesto]** Los *remakes* se modelan como obras abstractas independientes vinculadas opcionalmente al juego original (relación de linaje), mientras que los *remasters* o versiones *Complete/GOTY* podrían tratarse como ediciones o como obras separadas según criterio editorial.

### RF-02: Localización Nativa en Español e Internacionalización (ES/EN)
- **[Hecho]** El sistema debe ofrecer títulos (considerando variantes de España y Latinoamérica priorizando la accesibilidad), sinopsis y metadatos en español.
- **[Hecho]** Si la API externa de videojuegos devuelve la sinopsis únicamente en inglés, el sistema la traducirá automáticamente mediante una API de traducción.
- **[Inferencia]** Para mantener la accesibilidad sin fricción, la ficha mostrará el título más reconocible junto con los alias regionales (España/Latam) y ambos serán buscables sin exigir configuración regional previa. Asimismo, las traducciones automáticas deben almacenarse en caché en la base de datos local para no repetir llamadas ni agotar cuotas gratuitas.
- **[Hecho]** La interfaz de usuario (UI) soportará **español e inglés** (selector de idioma / i18n) para facilitar el alcance internacional manteniendo el español como idioma principal de lanzamiento.

### RF-03: Importación de Bibliotecas Externas y Registro Manual
- **[Hecho]** En el MVP, la sincronización automática real de biblioteca y horas jugadas se implementará para **Steam**; **PSN y Xbox** contarán con importación asistida/manual hasta validar una vía oficial y segura.
- **[Hecho]** El sistema debe evitar duplicar fichas en el perfil del usuario al combinar importación automática, importación asistida y registro manual.
- **[Inferencia]** Se requiere un motor de conciliación (*matching*) que mapee identificadores externos (Steam AppID y enlaces/títulos asistidos para PSN/Xbox) contra el catálogo canónico interno antes de insertar en la biblioteca del usuario.
- **[Supuesto]** La sincronización de Steam será bajo demanda (botón de "Sincronizar ahora") y requerirá que el usuario tenga los detalles de juegos de su perfil de Steam configurados como públicos.

### RF-04: Diario de Juego (*Playthroughs* y Sesiones Diarias)
- **[Hecho]** Un usuario debe poder registrar múltiples partidas (*playthroughs*) de un mismo juego y sesiones diarias.
- **[Inferencia]** Cada *playthrough* requiere al menos estado (jugando, completado, abandonado, pausado, rejugando), fecha de inicio/fin opcional, plataforma/edición asociada y vínculo opcional a sesiones diarias con duración o notas.
- **[Inferencia]** Las horas sincronizadas automáticamente desde plataformas externas se reflejarán como tiempo total de la plataforma/edición y no intentarán dividirse automáticamente entre múltiples *playthroughs* manuales, salvo que el usuario lo asigne.

### RF-05: Búsqueda y Ficha de Juego
- **[Hecho]** El sistema debe permitir buscar juegos y ver su ficha detallada.
- **[Inferencia]** La búsqueda debe tolerar títulos en español (España/Latam) y títulos originales en inglés, apoyándose en una caché/índice local combinado con consultas a la API externa para juegos no indexados aún.
- **[Inferencia]** La ficha mostrará carátula, título localizado, sinopsis, plataformas/ediciones, desarrollador/estudio, año de lanzamiento, distribución de puntuaciones de la comunidad y reseñas recientes.

### RF-06: Puntuación, Reseñas con Spoilers, Listas y Tarjetas Compartibles
- **[Hecho]** El sistema debe soportar puntuaciones en escala de 0.5 a 5.0 estrellas (incrementos de 0.5).
- **[Hecho]** Las reseñas deben incluir control/alerta de spoilers para ocultar contenido sensible por defecto hasta que el lector decida revelarlo.
- **[Hecho]** El sistema debe permitir crear listas personalizadas de juegos y generar tarjetas compartibles tanto para reseñas individuales como para el Top 4 del perfil.
- **[Inferencia]** Las tarjetas compartibles requieren generación dinámica de imágenes (p. ej. formato Open Graph / PNG descargable para redes sociales como X, Instagram Stories o WhatsApp) con la carátula, puntuación y cita o Top 4 del usuario.
- **[Supuesto]** Las listas pueden ser públicas o privadas y admiten ordenamiento personalizado o por ranking.

### RF-07: Perfil Público, Identidad (Top 4) y Red Social
- **[Hecho]** El usuario debe poder configurar un perfil público que destaque sus 4 juegos favoritos ("Top 4").
- **[Hecho]** Para maximizar la retención, el efecto red y la cuota de mercado en un producto tipo Letterboxd, el MVP debe incluir seguimiento entre usuarios (seguir / seguidores) y un *feed* de actividad de las cuentas seguidas, además de exploración global.
- **[Inferencia]** El perfil incluirá avatar, nombre de usuario único (`@handle`), biografía breve, estadísticas agregadas (juegos jugados, horas totales, reseñas), el Top 4, actividad reciente y acceso a sus listas.

---

## 4. Requisitos No Funcionales (RNF)

- **RNF-01 (Diseño Mobile-First y PWA):** **[Hecho]** La interfaz debe priorizar pantallas móviles y cumplir requisitos básicos de PWA (manifiesto web, iconos, capacidad de instalación en pantalla de inicio). **[Inferencia]** Debe mantener tiempos de carga iniciales rápidos en redes móviles (3G/4G) mediante renderizado híbrido o caché en el borde (*edge*).
- **RNF-02 (Presupuesto ~0 €):** **[Hecho]** Toda la infraestructura de lanzamiento (hosting, base de datos, autenticación, almacenamiento de imágenes y tareas programadas) debe operar dentro de capas gratuitas. **[Hecho]** Se debe evitar el almacenamiento masivo de binarios pesados en servidores propios, aprovechando URLs de carátulas cacheadas o CDN gratuitas y minimizando consultas redundantes a APIs externas.
- **RNF-03 (Seguridad y Secretos):** **[Hecho]** No se debe incluir ninguna clave de API ni secreto en el código fuente. **[Hecho]** Todas las credenciales (claves de IGDB/Twitch, Steam API Key, secretos OAuth, cadenas de conexión a BD) deben gestionarse mediante variables de entorno en el entorno de ejecución y nunca exponerse al cliente (navegador).
- **RNF-04 (Integridad Relacional y Consistencia):** **[Hecho]** El proyecto requiere evitar duplicados en catálogo y biblioteca. **[Hecho]** La base de datos relacional debe garantizar unicidad mediante claves únicas compuestas y restricciones de integridad referencial (p. ej., `(user_id, game_edition_id)` o mapeo único de IDs externos).
- **RNF-05 (Privacidad y Cumplimiento):** **[Inferencia]** Al manejar cuentas de usuario, reseñas y vinculación con plataformas externas, la aplicación debe cumplir principios básicos de protección de datos (consentimiento, eliminación de cuenta, no almacenar contraseñas en texto plano).
- **RNF-06 (Mantenibilidad):** **[Hecho]** Al ser un proyecto *greenfield* que puede crecer más allá del MVP, la arquitectura debe separar claramente el dominio del catálogo/diario de los adaptadores de sincronización externa (Steam, PSN, Xbox) para permitir añadir Nintendo Switch u otras plataformas en el futuro sin reescribir el núcleo.

---

## 5. Restricciones y Riesgos

### 5.1 Restricciones
- **[Hecho]** Presupuesto de infraestructura cercano a 0 € en el lanzamiento.
- **[Hecho]** Prohibición estricta de almacenar secretos o API keys en el código.
- **[Hecho]** Enfoque exclusivo en web responsive / PWA (sin apps nativas en tiendas).
- **[Hecho]** Sin pasarela de pagos ni suscripciones activas en el MVP.

### 5.2 Riesgos Críticos
1. **Importación de PSN y Xbox en fases posteriores (Riesgo Controlado en MVP):**
   - **[Hecho]** Al limitar la sincronización automática a Steam en el MVP y resolver PSN/Xbox mediante entrada asistida/manual, se elimina el riesgo de bloqueo o rotura por conectores no oficiales en el lanzamiento.
   - **[Hecho]** Riesgo residual: algunos usuarios de consola pueden percibir mayor fricción inicial frente a usuarios de PC/Steam; se mitiga con un buscador rápido y flujo guiado de importación asistida.
2. **Cuota gratuita de API de traducción automática (Riesgo Medio):**
   - **[Hecho]** Las sinopsis no disponibles en español se traducirán automáticamente mediante API de traducción.
   - **[Hecho]** Las APIs de traducción gratuitas tienen límites mensuales de caracteres. Si se traduce la misma sinopsis en cada visita, se agotará la cuota rápidamente.
   - **[Hecho]** Mitigación: Traducir *una sola vez* bajo demanda (al consultar o indexar el juego por primera vez) y persistir la traducción en PostgreSQL (`game_localizations`).
3. **Privacidad por defecto en Steam y otras plataformas (Riesgo Medio):**
   - **[Hecho]** Si un usuario de Steam tiene sus "Detalles de los juegos" en privado, la API oficial no devolverá su biblioteca ni sus horas jugadas. La UX debe guiar al usuario de forma clara para hacer público ese apartado temporalmente o permanentemente.
4. **Calidad de la localización al español en APIs externas (Riesgo Medio):**
   - **[Hecho]** Bases de datos como IGDB tienen una cobertura excelente de juegos, pero las sinopsis y títulos localizados específicos de España vs. Latam pueden estar incompletos o mayoritariamente en inglés.
   - **[Hecho]** Mitigación: Diseñar tablas de localización (`game_localizations`) propias sobre la base relacional para almacenar traducciones curadas, alias de búsqueda (España/Latam) y mecanismos de contribución o curación progresiva.
5. **Límites de capas gratuitas (Riesgo Medio):**
   - **[Hecho]** Las capas gratuitas de bases de datos relacionales (almacenamiento en MB, conexiones simultáneas, horas de cómputo) y de *hosting* (tiempo de ejecución *serverless*, ancho de banda) pueden saturarse si las sincronizaciones masivas de bibliotecas de cientos de juegos se ejecutan de forma síncrona o sin caché.
   - **[Hecho]** Mitigación: Cachear agresivamente el catálogo en la BD local para no golpear la API externa en cada búsqueda y procesar importaciones largas en lotes paginados.
6. **Licenciamiento de APIs externas al activar monetización (Riesgo Medio-Alto a futuro):**
   - **[Hecho]** El MVP no tiene suscripciones Pro ni pasarelas activas en la primera fase, pero existe intención de monetización futura.
   - **[Hecho]** (Ver `fuentes.md`) La API de IGDB es gratuita para proyectos no comerciales bajo el *Twitch Developer Service Agreement*, pero su uso comercial o monetizado exige aprobar un acuerdo de *partnership* con IGDB/Twitch (`partner@igdb.com`) y mostrar atribución a `IGDB.com`.
   - **[Hecho]** (Ver `fuentes.md`) La API de RAWG permite uso comercial en su capa gratuita solo hasta 20.000 peticiones/mes, 100.000 MAU y 500.000 vistas/mes (con hipervínculo obligatorio y prohibición de crear clones/competidores directos de RAWG), pasando luego a un plan Business (~149 $/mes).
   - **[Hecho]** Mitigación: Diseñar el catálogo propio en PostgreSQL desacoplado del proveedor externo y tramitar la aprobación comercial de IGDB antes de activar pagos o suscripciones Pro.

---

## 6. Stack Tecnológico Seleccionado (Opciones Recomendadas Confirmadas)

**[Hecho]** Se adoptan las opciones recomendadas (Opción A) en todas las capas para cumplir el presupuesto cercano a 0 €, nivel principiante / solución intermedia y requisitos de producto:

### 6.1 Frontend y Capa Web / PWA
- **[Hecho] Opción seleccionada: Next.js (App Router) con TypeScript y Tailwind CSS**
  - **[Hecho]** Permite *Server-Side Rendering* (SSR) y *React Server Components*, clave para SEO de fichas de videojuegos, reseñas públicas y generación dinámica de tarjetas compartibles (`@vercel/og` / `satori` en el servidor sin coste extra). Facilita la configuración de PWA y diseño *Mobile-First*.
  - **[Hecho]** Despliegue en capa gratuita de **Vercel** o **Cloudflare Pages**.
- *(Descartada para el MVP — Opción B: Astro / SvelteKit).*

### 6.2 Base de Datos Relacional y Backend / BaaS
- **[Hecho] Opción seleccionada: PostgreSQL gestionado en Supabase (capa gratuita)**
  - **[Hecho]** PostgreSQL encaja de forma natural con el modelo relacional estricto requerido (Obra Abstracta → Ediciones/Plataformas → Biblioteca de Usuario → Playthroughs → Sesiones), soporta búsqueda de texto completo (*Full-Text Search* con diccionario en español y extensión `pg_trgm` para tolerancia a erratas en títulos) e índices únicos compuestos para evitar duplicados.
  - **[Hecho]** Al usar **Supabase** (capa gratuita), se obtiene además autenticación integrada (OAuth con Google/Discord/Email) y almacenamiento de avatares/tarjetas en el mismo proyecto sin coste inicial.
- *(Descartada para el MVP — Opción B: Turso + Drizzle ORM).*

### 6.3 API Externa de Videojuegos (Fuente de Catálogo) y su Relación con la Monetización
- **[Hecho] Opción seleccionada: IGDB API (v4 vía Twitch Developer)**
  - **[Hecho]** (Ver `fuentes.md`) Es gratuita para uso no comercial bajo el *Twitch Developer Service Agreement* y ofrece un modelo de datos muy cercano al requerido (distingue juegos principales, DLCs, expansiones, *remakes*, versiones y enlaces externos).
  - **[Hecho]** (Ver `fuentes.md`) **Impacto de la monetización:** En la Fase 1 (MVP sin monetización) puede utilizarse bajo las condiciones estándar no comerciales. Antes de activar suscripciones Pro, anuncios o cualquier monetización, es obligatorio solicitar y obtener un acuerdo de *commercial partnership* escribiendo a `partner@igdb.com` e incluir atribución visible a `IGDB.com`. Incluso para proyectos comerciales aprobados, IGDB no cobra una cuota mensual de API y permite almacenar/cachear los datos localmente (incluyendo *dumps* cada 24 horas).
  - **[Hecho]** Su principal debilidad es que el soporte nativo de sinopsis en español es parcial, por lo que se combina con caché local en PostgreSQL y traducción automática.
- *(Descartada como base principal — Opción B: RAWG API, por límites gratuitos estrictos, salto a ~149 $/mes y prohibición de competidores directos; Steam Store API puede usarse solo como complemento puntual de PC).*

### 6.4 Generación de Tarjetas Compartibles
- **[Hecho] Opción seleccionada:** Renderizado SVG-a-PNG bajo demanda en funciones *Edge/Serverless* (`satori` / `next/og`), evitando almacenar miles de imágenes pregeneradas en disco para no consumir la cuota gratuita de almacenamiento.

---

## 7. Criterios de Aceptación Comprobables

A continuación se traducen los criterios del requerimiento en condiciones verificables mediante pruebas funcionales:

1. **Unicidad del catálogo (Obra vs. Edición/Plataforma):**
   - **[Hecho]** El catálogo evita duplicados separando el concepto abstracto del juego de sus ediciones/plataformas.
   - **[Hecho]** *Prueba verificable:* Dado un mismo juego disponible en Steam y PS5 (y con un DLC asociado), en la búsqueda general del catálogo aparece una única ficha principal de la obra abstracta, y dentro de ella se listan sus ediciones/plataformas y DLCs vinculados sin crear fichas principales duplicadas.
2. **Importación y registro sin duplicados en el perfil:**
   - **[Hecho]** Un usuario puede importar su biblioteca externa o registrar un juego manualmente sin duplicar fichas en su perfil.
   - **[Hecho]** *Prueba verificable:* Si un usuario registra manualmente un juego en una plataforma (p. ej., Steam) y posteriormente ejecuta la sincronización de su cuenta de Steam donde posee ese mismo juego, el sistema actualiza/vincula el registro existente (incorporando horas jugadas e ID externo) en lugar de crear una segunda entrada duplicada para la misma edición.
3. **Múltiples *playthroughs* y sesiones diarias:**
   - **[Hecho]** Un usuario puede registrar múltiples partidas (*playthroughs*) de un mismo juego y sesiones diarias.
   - **[Hecho]** *Prueba verificable:* Para un mismo juego en la biblioteca del usuario, es posible crear al menos 2 *playthroughs* independientes (p. ej., uno "Completado" y otro "En curso"), asociar múltiples sesiones con fecha y duración a cada uno, y consultar el historial cronológico sin sobrescribir partidas anteriores.
4. **Flujo completo de búsqueda, ficha, puntuación, reseña con spoilers y Top 4:**
   - **[Hecho]** El sistema permite buscar juegos, ver su ficha, puntuarlos, escribir reseñas con alerta de spoilers y configurar un perfil público con 4 favoritos.
   - **[Hecho]** *Prueba verificable:* Un usuario autenticado puede: (a) buscar un juego por su título en español o inglés y abrir su ficha; (b) asignar una puntuación válida en pasos de 0.5 entre `0.5` y `5.0` (rechazando valores fuera de rango como `0.0`, `5.5` o `3.3`); (c) publicar una reseña marcada como "contiene spoilers" y comprobar que en la vista pública el texto aparece oculto bajo una advertencia interactiva hasta pulsar "Mostrar spoiler"; y (d) seleccionar exactamente hasta 4 juegos favoritos visibles en la URL de su perfil público.
5. **Localización en español e interfaz bilingüe (ES/EN):**
   - **[Hecho]** Títulos en España/Latam, sinopsis y metadatos en español, con opción de idioma inglés en la interfaz de usuario.
   - **[Hecho]** *Prueba verificable:* Los textos de interfaz permiten alternar entre español e inglés; los metadatos principales se muestran en español (traduciendo automáticamente sinopsis faltantes y cacheándolas); y cuando existen variantes regionales registradas (España / Latam), la ficha y la búsqueda resuelven correctamente ambas variantes hacia el mismo juego canónico.
6. **Seguridad de secretos:**
   - **[Hecho]** No incluir claves de API ni secretos en el código.
   - **[Hecho]** *Prueba verificable:* Una inspección del repositorio y de los *bundles* enviados al cliente confirma ausencia total de credenciales privadas; todas las llamadas a APIs externas autenticadas se realizan desde el servidor usando variables de entorno.
7. **Tarjetas compartibles (reseña individual y Top 4):**
   - **[Hecho]** El sistema debe generar bajo demanda tarjetas PNG/Open Graph para una reseña individual y para el Top 4 del perfil.
   - **[Hecho]** *Prueba verificable:* Al solicitar la ruta de tarjeta de una reseña existente se obtiene respuesta `200` con `Content-Type: image/png` y una imagen con carátula, puntuación y cita; al solicitar la tarjeta del Top 4 de un perfil con 4 favoritos se obtiene una imagen con esos 4 juegos. Las rutas no dependen de imágenes pregeneradas almacenadas en masa y fallan de forma controlada (404/400) si el recurso no existe o no es público.
8. **Listas personalizadas:**
   - **[Hecho]** El sistema debe permitir crear listas públicas o privadas, añadir juegos y ordenarlos.
   - **[Hecho]** *Prueba verificable:* Un usuario autenticado crea una lista privada y otra pública; la privada no aparece en la vista pública ni es accesible sin sesión del propietario; la pública aparece en su perfil con el orden configurado; un usuario no propietario no puede modificar ninguna.
9. **Seguimiento y *feed* social:**
   - **[Hecho]** El sistema debe permitir seguir/dejar de seguir usuarios y mostrar un *feed* de actividad de las cuentas seguidas.
   - **[Hecho]** *Prueba verificable:* El usuario A sigue a B; las actividades públicas de B aparecen en el *feed* de A y dejan de aparecer al dejar de seguir; las actividades de perfiles o listas privadas no se filtran al *feed*.
10. **PWA y diseño Mobile-First:**
   - **[Hecho]** La aplicación debe ser instalable como PWA y usable en pantallas móviles.
   - **[Hecho]** *Prueba verificable:* El manifiesto web (`app/manifest.ts` o equivalente) pasa validación formal y declara `name`, `short_name`, `start_url`, `display: "standalone"` e iconos accesibles (al menos 192×192 y 512×512); sobre HTTPS el navegador considera la app instalable; las vistas principales se renderizan sin desbordamiento horizontal en viewport móvil. El objetivo mínimo de rendimiento medible se definirá en `06-plan.md`.
11. **Privacidad y eliminación de cuenta:**
   - **[Inferencia]** La aplicación debe gestionar consentimiento básico y permitir la eliminación de la cuenta y sus datos asociados.
   - **[Hecho]** *Prueba verificable:* Un usuario autenticado puede solicitar la eliminación de su cuenta desde ajustes; tras completarla, su sesión queda invalidada y sus datos personales (perfil, biblioteca, reseñas, listas y seguimientos) dejan de ser accesibles conforme a la política definida en el plan; no existen contraseñas almacenadas en texto plano.

---

## 8. Preguntas Clarificadoras y Respuestas (Paso 2)

Durante el Paso 2 se formularon al solicitante las siguientes preguntas y se obtuvieron las respuestas que cierran el alcance:

| # | Pregunta | Respuesta del solicitante |
| :--- | :--- | :--- |
| 1 | ¿Qué nivel técnico y de solución se espera? | Solicitante principiante; solución de nivel **Intermedio**. |
| 2 | ¿Cómo se abordan PSN y Xbox en el MVP? | Sincronización automática real solo con **Steam**; **PSN y Xbox** mediante importación asistida/manual, sin *scrapers* ni conexiones no oficiales. |
| 3 | ¿Cómo priorizar títulos España vs. Latam? | Priorizar **accesibilidad**: título principal reconocible + alias regionales buscables sin configuración previa. |
| 4 | ¿Qué hacer si una sinopsis solo existe en inglés? | Traducción automática mediante **API de traducción**, cacheada en base de datos para respetar cuotas gratuitas. |
| 5 | ¿Qué tarjetas compartibles entran en el MVP? | **Ambas**: reseña individual y Top 4 del perfil. |
| 6 | ¿Qué alcance social incluye el MVP? | **Seguimiento entre usuarios y *feed* de actividad**, además de perfiles públicos, listas y reseñas. |
| 7 | ¿Qué idiomas tendrá la interfaz? | **Español e inglés** en la UI, manteniendo la localización nativa española del catálogo. |
| 8 | ¿Qué stack tecnológico se adopta? | Todas las opciones recomendadas (**Opción A**): Next.js App Router + TypeScript + Tailwind, Supabase, IGDB API v4 y `satori`/`next/og`. |

**Decisión pendiente (supuesto abierto):** el proveedor concreto de la API de traducción gratuita y sus límites/cuota se concretarán en el Paso 6 (`06-plan.md`).

---

## 9. Decisiones Clarificadas (Cerradas con el Solicitante)

Todas las ambigüedades iniciales han quedado resueltas para pasar a diseño de arquitectura cuando se solicite:

1. **[Hecho] Nivel técnico y profundidad:** Solicitante de nivel **principiante**; nivel de solución esperado **Intermedio** (actualizado en `01-requerimiento-letterbox-juegos.md`).
2. **[Hecho] Estrategia PSN y Xbox:** Sincronización automática real solo con **Steam** en el MVP; **PSN y Xbox** mediante importación asistida/manual hasta validar una vía oficial y segura.
3. **[Hecho] Localización España vs. Latam:** Priorizar **accesibilidad** (título principal reconocible + alias regionales buscables en ficha sin exigir configuración previa).
4. **[Hecho] Sinopsis sin español:** Traducción automática mediante **API de traducción** (cacheada en base de datos para respetar capas gratuitas).
5. **[Hecho] Tarjetas compartibles:** Soportar **ambas** en el MVP (tarjeta de reseña individual y tarjeta del Top 4 del perfil).
6. **[Hecho] Alcance social:** Incluir **seguimiento entre usuarios y *feed* de actividad** junto con perfiles públicos, listas y reseñas para maximizar retención y cuota de mercado.
7. **[Hecho] Idioma de la interfaz:** Soporte para **español e inglés** en la UI (internacionalización), manteniendo la localización nativa en español (España/Latam) como foco de catálogo.
8. **[Hecho] Stack tecnológico:** Se adoptan todas las opciones recomendadas (**Next.js App Router + TypeScript + Tailwind CSS**, **Supabase PostgreSQL/Auth/Storage**, **IGDB API v4**, y **`satori` / `next/og`**).
