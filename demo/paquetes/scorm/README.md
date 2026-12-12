# Paquete SCORM · actividades de practica-kit

Plantilla para llevar **una actividad** de practica-kit a Moodle como **paquete SCORM**,
de modo que la nota se registre en el libro de calificaciones. Pensado para migrar
**poco a poco**: un paquete por actividad.

## Cómo funciona

- `index.html` es el SCO: contiene **una** actividad (`pk-quiz` o `pk-dnd`) con
  `data-report="scorm"`. Al terminar, `practica-kit.js` localiza la API del LMS
  (SCORM 1.2 o 2004) y registra `score` + aprobado/completado. Moodle guarda la nota.
- `imsmanifest.xml` declara el SCO y `masteryscore` = 80 (umbral de aprobación).
- Fuera de un LMS (demo/GitHub Pages) el reporte **no hace nada**: la misma actividad
  sigue funcionando como autoevaluación.

## Pasos

1. Edita `index.html`:
   - Elige el nivel en `<main class="aula aula--basico|intermedio|avanzado pk">`.
   - Sustituye el JSON de la actividad (quiz o drag & drop). Deja `data-report="scorm"`.
   - Ajusta `data-pass` si el umbral no es 80 (y el `<adlcp:masteryscore>` del manifiesto).
2. Genera el zip autocontenido (incluye el kit):
   ```bash
   ./construir.sh mi-actividad.zip
   ```
3. En Moodle: **Agregar una actividad → Paquete SCORM** → sube el zip.
4. Para la **compuerta del 80%**: en Moodle usa *Restricción de acceso* en la siguiente
   lección/actividad con la condición "calificación ≥ 80" sobre este SCORM.

## Notas

- El MCP solo **arma** el contenido; **no** registra la nota (eso ocurre en tiempo de
  ejecución, dentro de Moodle). El puente vive en `practica-kit.js` (reportador SCORM).
- Además del reporte SCORM, cada actividad emite el evento DOM `ga:activity-result`
  (`{ id, score, max, pct, passed }`) por si integras por LTI/xAPI u otro host.
- Las fuentes se cargan de Google Fonts (CDN). Si el LMS está aislado sin internet,
  descarga las fuentes a `recursos/` y cámbialas en `index.html`.
