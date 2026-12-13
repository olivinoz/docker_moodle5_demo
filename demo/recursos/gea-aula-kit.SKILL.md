---
name: gea-aula-kit
description: Sistema de componentes de aula (Aula Kit + Practica Kit) para que el agente GEA genere el CONTENIDO HTML real de las lecciones y las ACTIVIDADES evaluables de un curso en Moodle. Provee el inventario de elementos (legible por máquina), sus plantillas/ejemplos de marcado, el CSS/JS del kit y la plantilla de empaquetado SCORM para que las notas entren al libro de calificaciones. Úsalo después de gea-EC0366 (diseño/estructura) para producir el HTML que se pega en Moodle y los paquetes de actividad. GEA elige QUÉ elemento usar y rellena sus campos; NO inventa estilos, variantes ni valores: todo lo fijo sale de la marca y de este inventario.
---

# `gea-aula-kit` — Componentes de Aula y Actividades (GEA)

Esta skill son los **insumos** para materializar un curso: cuando ya hay estructura y
contenido pedagógico (de `gea-EC0249` / `gea-EC0366`), aquí GEA **elige elementos**,
**rellena sus campos** y **emite el HTML** de la marca, además de **empaquetar las
actividades** para que reporten calificación a Moodle.

Fuente de verdad legible por máquina: [kits-inventario.json](references/kits-inventario.json).
Ejemplos de marcado ya montados (plantillas a imitar): [references/ejemplos/](references/ejemplos/).

---

## Cuándo activar
- Cuando GEA va a **redactar/montar el contenido real** de una lección o a **crear una actividad** evaluable.
- Después de tener la estructura del curso (p. ej. tras `gea-EC0366`).

## Regla de archivos (igual que el resto de skills)
- **Insumos (solo lectura):** viven en esta skill — `assets/recursos/` (CSS/JS del kit),
  `assets/paquetes/scorm/` (plantilla SCORM) y `references/` (inventario y ejemplos).
  **Nunca** se sobrescriben.
- **Entregables generados:** se guardan en `entregables/<CODIGO_CURSO>/` en la raíz del
  proyecto (HTML de lecciones, paquetes de actividad, etc.).

---

## Los dos kits y la frontera de decisión

**La pregunta que decide todo:** *¿la pieza produce un resultado evaluable o cambia el
estado del alumno (calificación, compuerta de avance)?*
- **No → `aula-kit`** (editorial: se lee o se revela, no bloquea).
- **Sí → `practica-kit`** (evaluable: puntúa y puede bloquear el avance).

Las **flashcards**, el **acordeón**, el **término/glosario** y la **terminal guiada** son
`aula-kit` aunque sean interactivos: solo revelan, no califican.

## Niveles (colorimetría fija)
Cada aula declara su nivel en `<main class="aula aula--NIVEL pk">`:
- `aula--basico` → cian · 1 barra
- `aula--intermedio` → steel · 2 barras
- `aula--avanzado` → naranja · 3 barras

Los elementos interactivos adoptan el color del nivel (`--lvl`). **Excepción:** los
**callouts** conservan siempre sus colores semánticos. Añade la clase `pk` a `<main>` si la
lección incluye actividades de practica-kit.

---

## Cómo trabaja GEA con esto (flujo)

1. **Lee el inventario** (`references/kits-inventario.json`): qué elementos existen, sus
   `slots` (campos a llenar), `variantes`, `reglas` y si son `evaluable`.
2. **Elige elementos** según tus reglas pedagógicas y el nivel del aula.
3. **Rellena**:
   - Elementos **declarativos** (quiz, drag&drop, terminal interactiva, curso por
     interacciones): emite su **bloque JSON** (esquema exacto en el inventario). Es lo más directo.
   - Elementos **editoriales** (callout, código, pestañas, tabla, término, flashcards,
     tarjetas, acordeón): copia el **marcado del ejemplo** correspondiente en
     `references/ejemplos/` y sustituye el texto. No inventes clases ni estilos.
4. **Ensambla la lección**: envuélvela en `<main class="aula aula--NIVEL pk" data-course>`
   con interacciones (`.canvas`), progreso y pager (ver `curso-shp-basico.html`). Incluye en
   `<head>`: `geoz-css-666b31b8.css`, `aula-kit.css`, `practica-kit.css` y, con `defer`,
   `aula-kit.js` y `practica-kit.js` (están en `assets/recursos/`).
   - **Barra superior (`.aula-bar`)**: `.aula-bar__brand` = "G-Academy" (fijo) y
     `.aula-bar__course` = **el nombre del CURSO tal como aparece en la biblioteca**
     (p. ej. "PostGIS · Proximidad e índices · Avanzado"), **no** el de la lección.
     El nombre de la lección va **solo** en el H1 (`.ga-lesson-head__title`).
5. **Actividad final** (opcional por lección): coloca un `pk-quiz` o `pk-dnd` con `data-pass`
   (umbral, 80% por defecto). Tú decides según nivel qué tipo de evaluación proponer.

### Esquemas declarativos (resumen; detalle en el inventario)
- **Quiz:** `<div class="pk-quiz" data-quiz data-pass="80">` + `<script type="application/json">{ "title": "...", "questions": [ { "q":"", "opts":["","","",""], "correct":0 } ] }</script>`
- **Drag & drop:** `<div class="pk-dnd" data-dnd data-pass="80">` + `{ "hint":"", "zones":[{"id":"","title":""}], "items":[{"text":"","cat":"id-de-zona"}] }`
- **Terminal interactiva:** `<figure class="ga-console" data-lang="bash|psql|python|r" data-interactive>` + `[ { "prompt":"$", "cmd":"", "out":"" } ]`

---

## Calificación en Moodle (importante)

El contenido HTML pegado en Moodle **no** registra nota por sí solo; GEA/el MCP solo
**arman**. Para que una actividad cuente en el libro de calificaciones:

- Dale a la actividad `data-report="scorm"`.
- **Empaquétala como SCORM** con la plantilla de `assets/paquetes/scorm/`:
  1. Edita `index.html` (nivel + el JSON de la actividad).
  2. `./construir.sh <salida>.zip` (arma un zip autocontenido con el kit).
  3. Súbelo en Moodle como **Paquete SCORM**.
  4. Compuerta del 80%: usa *Restricción de acceso* en la siguiente actividad con
     "calificación ≥ 80".
- La nota se registra en **tiempo de ejecución** (dentro de Moodle), no desde el MCP.
- Cada actividad también emite el evento DOM `ga:activity-result { id, score, max, pct, passed }`
  por si se integra por LTI/xAPI.

Ver `assets/paquetes/scorm/README.md` para el detalle.

---

## Taxonomía de lenguajes (`data-lang`)
`python · r · bash · shell · sql · psql · javascript · json · html · css · yaml · text`
(+ un descriptor libre a la derecha de la etiqueta, p. ej. "Consola de QGIS").

## Pendientes conocidos
- Posible kit "sandbox" (consola interactiva **evaluada**, tipo DataCamp): aún por definir.
- Las plantillas HTML por elemento hoy se toman de `references/ejemplos/`; si se desea, se
  pueden incrustar como campo `plantilla` en el inventario.
