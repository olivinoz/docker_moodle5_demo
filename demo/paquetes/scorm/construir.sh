#!/usr/bin/env bash
# Arma un paquete SCORM 1.2 autocontenido con el kit incluido.
# Uso:   ./construir.sh [nombre-salida.zip]
# Luego: Moodle → Agregar actividad → Paquete SCORM → sube el .zip.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
src="$here/../../recursos"
out="${1:-$here/paquete-scorm.zip}"
build="$here/build"

assets=(geoz-css-666b31b8.css aula-kit.css practica-kit.css aula-kit.js practica-kit.js)

rm -rf "$build"; mkdir -p "$build/recursos"
cp "$here/index.html" "$here/imsmanifest.xml" "$build/"
for f in "${assets[@]}"; do
  cp "$src/$f" "$build/recursos/"
done

( cd "$build" && zip -qr "$out" . )
rm -rf "$build"
echo "Creado: $out"
echo "Contenido: index.html, imsmanifest.xml, recursos/ (${#assets[@]} archivos)"
