#!/usr/bin/env bash
# Sincroniza los kits (aula-kit + practica-kit) del demo hacia la skill del MCP.
# Uso:   ./recursos/sync-a-mcp.sh [ruta-skill-destino]
# Default: la skill gea-aula-kit del proyecto MCP.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"          # .../demo/recursos
demo="$(cd "$here/.." && pwd)"                   # .../demo
dst="${1:-/Users/olivinoz/code_projects/_g_academy-nuevomoodle-mcp/.gemini/skills/gea-aula-kit}"

[ -d "$dst" ] || { echo "No existe el destino: $dst"; exit 1; }
mkdir -p "$dst/assets/recursos" "$dst/assets/paquetes/scorm" "$dst/references/ejemplos"

# Runtime (CSS/JS del kit + base de marca)
cp "$here/geoz-css-666b31b8.css" "$here/aula-kit.css" "$here/aula-kit.js" \
   "$here/practica-kit.css" "$here/practica-kit.js" "$dst/assets/recursos/"

# SKILL.md (fuente en el demo; se copia a la raíz de la skill)
cp "$here/gea-aula-kit.SKILL.md" "$dst/SKILL.md"

# Inventario (reglas para la skill)
cp "$here/kits-inventario.json" "$dst/references/"

# Plantilla de paquete SCORM
cp "$demo/paquetes/scorm/imsmanifest.xml" "$demo/paquetes/scorm/index.html" \
   "$demo/paquetes/scorm/construir.sh" "$demo/paquetes/scorm/README.md" "$dst/assets/paquetes/scorm/"
chmod +x "$dst/assets/paquetes/scorm/construir.sh"

# Ejemplos de marcado (plantillas que la skill imita)
cp "$demo/curso-shp-basico.html" "$demo/curso-r-intermedio.html" "$demo/curso-postgis-avanzado.html" \
   "$demo/aula-terminales-demo.html" "$demo/aula-flashcards-demo.html" \
   "$demo/practica-quiz-demo.html" "$demo/practica-dnd-demo.html" "$dst/references/ejemplos/"

echo "Sincronizado a: $dst"
echo "  SKILL.md · assets/recursos/ (5) · references/kits-inventario.json · assets/paquetes/scorm/ (4) · references/ejemplos/ (7)"
