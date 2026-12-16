#!/bin/bash
# Genera los modelos con Blender y los comprime en m/. Uso: bash src/modelos.sh <carpeta temporal>
cd "$(dirname "$0")/.." || exit 1
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P src/modelos.py -- "$1" | grep -E "^OK|Error"
for f in "$1"/*.glb; do
  npx gltf-transform optimize "$f" "m/$(basename "$f")" --compress meshopt --texture-compress false --simplify false --flatten false --join false --instance false --palette false --prune-attributes false > /dev/null || echo "fallo $f"
done
