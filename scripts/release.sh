#!/usr/bin/env bash

set -e

# Ubicación raíz del proyecto
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# 1. Verificar cambios no confirmados
if [ -n "$(git status --porcelain)" ]; then
  echo "❌ Error: Tienes cambios sin confirmar en Git."
  echo "Por favor guarda tus cambios o realiza un commit antes de lanzar un release."
  exit 1
fi

# 2. Obtener la versión actual de package.json
CURRENT_VERSION=$(node -p "require('./package.json').version")
echo "📌 Versión actual: v$CURRENT_VERSION"

# 3. Determinar incremento (patch por defecto, o minor, major, vX.Y.Z)
BUMP=${1:-patch}

# 4. Incrementar versión en package.json
NEW_VERSION=$(npm version $BUMP --no-git-tag-version)
CLEAN_VERSION="${NEW_VERSION#v}"
TAG_NAME="v${CLEAN_VERSION}"

echo "🚀 Generando nuevo release: $TAG_NAME"

# Sincronizar versión en frontend/package.json
node -e "
const fs = require('fs');
const pkgPath = './frontend/package.json';
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = '${CLEAN_VERSION}';
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
"

# 5. Commit y Tag en Git
git add package.json frontend/package.json
git commit -m "chore(release): $TAG_NAME"
git tag -a "$TAG_NAME" -m "Release $TAG_NAME"

echo "✅ Versión $TAG_NAME etiquetada en Git local."

# 6. Subir cambios y tags a GitHub para activar el pipeline
echo "📤 Subiendo tag $TAG_NAME a GitHub para iniciar el build de binarios..."
git push origin main
git push origin "$TAG_NAME"

echo ""
echo "🎉 ¡Release $TAG_NAME publicado con éxito!"
echo "🐙 El pipeline de GitHub Actions se ha activado y creará los ejecutables para macOS, Windows y Linux automáticamente."
