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

# 4. Calcular e incrementar versión en todos los archivos de configuración
NEW_VERSION=$(node -e "
const fs = require('fs');
const current = require('./package.json').version;
const bump = process.argv[1];

let [major, minor, patch] = current.split('.').map(Number);

let nextVersion;
if (bump === 'major') {
  nextVersion = \`\${major + 1}.0.0\`;
} else if (bump === 'minor') {
  nextVersion = \`\${major}.\${minor + 1}.0\`;
} else if (bump === 'patch') {
  nextVersion = \`\${major}.\${minor}.\${patch + 1}\`;
} else if (/^\d+\.\d+\.\d+/.test(bump.replace(/^v/, ''))) {
  nextVersion = bump.replace(/^v/, '');
} else {
  console.error('Tipo de versión inválido: ' + bump);
  process.exit(1);
}

// 1. package.json raíz
const rootPkgPath = './package.json';
const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
rootPkg.version = nextVersion;
fs.writeFileSync(rootPkgPath, JSON.stringify(rootPkg, null, 2) + '\n');

// 2. frontend/package.json
const frontendPkgPath = './frontend/package.json';
if (fs.existsSync(frontendPkgPath)) {
  const frontPkg = JSON.parse(fs.readFileSync(frontendPkgPath, 'utf8'));
  frontPkg.version = nextVersion;
  fs.writeFileSync(frontendPkgPath, JSON.stringify(frontPkg, null, 2) + '\n');
}

// 3. extension/manifest.json
const manifestPath = './extension/manifest.json';
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.version = nextVersion;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}

console.log(nextVersion);
" "$BUMP")

CLEAN_VERSION="${NEW_VERSION#v}"
TAG_NAME="v${CLEAN_VERSION}"

echo "🚀 Generando nuevo release: $TAG_NAME"

# 5. Generar changelog automático para la nueva versión
echo "📝 Compilando changelog para $TAG_NAME..."
node scripts/generate-changelog.js "$CLEAN_VERSION"

# 6. Commit y Tag en Git
git add package.json frontend/package.json extension/manifest.json CHANGELOG.md 2>/dev/null || \
git add package.json frontend/package.json CHANGELOG.md

# Incluir también los JSON si el desarrollador los preparó para este release
git add src/shared/data/changelog.json src/shared/data/i18n/changelog/*.json 2>/dev/null || true

git commit -m "chore(release): $TAG_NAME"
git tag -a "$TAG_NAME" -m "Release $TAG_NAME"

echo "✅ Versión $TAG_NAME sincronizada y etiquetada en Git local."

# 7. Subir cambios y tags a GitHub para activar el pipeline
echo "📤 Subiendo tag $TAG_NAME a GitHub para iniciar el build de binarios..."
git push origin main
git push origin "$TAG_NAME"

echo ""
echo "🎉 ¡Release $TAG_NAME publicado con éxito!"
echo "🐙 El pipeline de CI/CD se ha activado y creará los ejecutables para macOS, Windows y Linux automáticamente."
