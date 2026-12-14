---
name: conventional-commits
description: >-
  Versión ágil y simplificada de conventional-commits-full. Convierte los cambios
  pendientes de un repositorio Git en commits atómicos conformes a Conventional
  Commits y a la convención de Angular, y determina su impacto en SemVer. Úsala
  únicamente cuando el usuario lo pida de forma expresa («haz commit», «commitea
  esto», «guarda los cambios en git» o /conventional-commits), nunca
  automáticamente por iniciativa propia. Para casos complejos (selección de hunks,
  reversiones complejas, obsolescencias o versionado 0.y.z), usa
  conventional-commits-full.
---

Idioma de los commits: Español

# Conventional Commits (versión ágil)

Esta skill guía la creación de commits atómicos conformes a Conventional Commits y Angular, calculando su impacto en Semantic Versioning (SemVer). Para casos complejos (selección parcial de *hunks*, reversiones complejas, obsolescencias `DEPRECATED:` o versionado `0.y.z`), remítete a [conventional-commits-full](../conventional-commits-full/SKILL.md).

## Mensaje del commit

```text
<tipo>(<ámbito>): <descripción>

[body]

[footers]
```

## Tipos

| Tipo | Cuándo usarlo | Impacto SemVer |
| :--- | :--- | :--- |
| `feat` | Nueva funcionalidad visible | `MINOR` |
| `fix` | Corrección de un fallo | `PATCH` |
| `docs` | Cambios solo en documentación | ninguno |
| `refactor` | Reestructuración sin cambiar comportamiento | ninguno |
| `perf` | Mejora de rendimiento | ninguno |
| `test` | Añadir o corregir pruebas | ninguno |
| `build` | Sistema de compilación o dependencias | ninguno |
| `ci` | Integración continua o flujos CI | ninguno |
| `style` | Formato, espacios o estilo sin lógica | ninguno |
| `chore` | Tareas de mantenimiento o scripts auxiliares | ninguno |

> Un cambio incompatible (*breaking change*) hace que el impacto sea `MAJOR` con cualquier tipo.

## Reglas del mensaje

- **Descripción**: infinitivo en presente, primera letra en minúscula y sin punto final.
- **Título completo**: máximo 72 caracteres.
- **Body**: obligatorio salvo en `docs`; explica el porqué en tercera persona del presente.
- **Líneas de body y footers**: máximo 72 caracteres cada una.
- **Footers**: al final, tras una línea en blanco (`Token: value` o `Token #value`).
- Prohibido inventar motivaciones, números de *issue* o SHA.

## Cambios incompatibles

Añade `!` antes de `:` en el título (`feat(schema)!: eliminar columna obsoleta`) e incluye el footer `BREAKING CHANGE:` en mayúsculas con un resumen y una descripción del cambio.

## Reversiones

- Título: `revert: <título del commit revertido>`
- Body: `This reverts commit <SHA>.` seguido del motivo.
- Footer: `Refs: <SHA>`

## Commits atómicos

- Un único cambio lógico por commit.
- Pruebas siempre en commits separados de la implementación, con orden implementación antes que pruebas.
- Preparación solo con rutas explícitas (`git add -- <path>`), nunca `git add .` ni `git commit -a`.

## Seguridad

- Nunca ejecutar la skill ni crear commits automáticamente.
- Presentar siempre un plan y esperar confirmación explícita del usuario (salvo indicación expresa en contra en la petición actual).
- Nunca incluir secretos ni credenciales.
- No hacer `push` ni cambiar versiones o etiquetas sin petición expresa.
- No atribuir la autoría o coautoría de un commit al modelo o al agente.

## Convenciones de este repositorio (Gamenjoy)

- **Español**: título en infinitivo, *body* en tercera persona del presente.
- **Ámbitos del proyecto `Gamenjoy`**:
  - Documentación y metodología: `planteamiento`, `docs`, `agents`
  - Base de datos: `schema`, `migrations`, `rls`
  - Dominio e integraciones: `catalog`, `library`, `sync`, `reviews`, `social`, `auth`
  - Interfaz y plataforma: `ui`, `i18n`, `pwa`, `og`, `config`
  *(o un sustantivo corto si afecta a otra zona).*
- **Seguridad adicional**: nunca preparar ni commitear archivos `.env`, `.env.local` o cualquier credencial/clave de API (solo `.env.example` sin valores reales).
- **Gestión de ramas (sin Gitflow)**: este repositorio no utiliza Gitflow. Verifica la rama actual con `git branch --show-current` y trabaja sobre la rama activa (por ejemplo `main` o la indicada por el usuario). Solo crea o cambia de rama si el usuario lo solicita expresamente.

## Flujo

1. **Inspección**: ejecuta `git status --porcelain=v1 --untracked-files=all`, `git diff` y `git branch --show-current`.
2. **Planificación**: divide los cambios en unidades lógicas, presenta el plan (rama actual, tipos, ámbitos y mensajes propuestos) y espera confirmación explícita.
3. **Ejecución**: si el usuario solicitó crear o cambiar de rama, hazlo tras su confirmación; para cada commit ejecuta `git add -- <rutas>`, comprueba `git diff --cached` y confirma con `git commit -F <archivo>` usando un archivo temporal fuera del repositorio.
4. **Verificación**: comprueba el resultado con `git log -1 --format=%B` y termina con `git status`.

## SemVer

- `feat` → `MINOR`
- `fix` → `PATCH`
- Cambio incompatible (`!` / `BREAKING CHANGE:`) → `MAJOR`
- Resto de tipos → ninguno
- El incremento del conjunto corresponde al impacto máximo entre todos los commits incluidos. Prohibido modificar versiones o etiquetas sin petición expresa.
