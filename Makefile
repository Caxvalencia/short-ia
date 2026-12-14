# ==============================================================================
# Makefile — Short-IA Desktop Multiplatform Builder
# ==============================================================================

.PHONY: help build build-mac build-win build-desktop dist-linux dist-all clean release release-minor release-major release-set version changelog

# Imagen de Docker para Linux packaging
IMAGE_NAME = short-ia-builder

help:
	@echo "🛠️ Short-IA Desktop Build Commands:"
	@echo "  make version       - Muestra la versión actual de package.json"
	@echo "  make changelog     - Genera y sincroniza el changelog e i18n para la versión actual"
	@echo "  make release       - Incrementa versión patch (v0.1.9 -> v0.1.10), genera changelog y sube tag"
	@echo "  make release-minor - Incrementa versión minor (v0.1.9 -> v0.2.0), genera changelog y sube tag"
	@echo "  make release-major - Incrementa versión major (v0.1.9 -> v1.0.0), genera changelog y sube tag"
	@echo "  make release-set VERSION=1.2.3 - Publica una versión semántica específica (ej. v1.2.3)"
	@echo "  make build         - Compila la app web/backend (TypeScript + Angular)"
	@echo "  make build-mac     - Compila el instalador nativo para macOS (.dmg y .zip)"
	@echo "  make build-win     - Compila el instalador para Windows (.exe)"
	@echo "  make build-desktop - Compila macOS + Windows directamente en tu Mac"
	@echo "  make dist-linux    - Compila los paquetes para Linux (.AppImage y .deb) usando Docker"
	@echo "  make dist-all      - Compila para TODOS los sistemas (macOS + Windows nativos, Linux en Docker)"
	@echo "  make clean         - Limpia las carpetas de dist y dist-desktop"

# 🏷️ Consultar versión actual
version:
	@node -e "console.log('📌 Versión actual: v' + require('./package.json').version)"

# 📝 Generar changelog para la versión actual
changelog:
	@node scripts/generate-changelog.js

# 🚀 Publicar nuevo release (patch por defecto)
release:
	@bash scripts/release.sh patch

# 🚀 Publicar nuevo release minor
release-minor:
	@bash scripts/release.sh minor

# 🚀 Publicar nuevo release major
release-major:
	@bash scripts/release.sh major

# 🚀 Publicar una versión semántica específica (uso: make release-set VERSION=1.2.3)
release-set:
	@if [ -z "$(VERSION)" ]; then \
		echo "❌ Debes indicar VERSION. Ejemplo: make release-set VERSION=1.0.0"; \
		exit 1; \
	fi
	@bash scripts/release.sh "$(VERSION)"

# 🏗️ Compilar código fuente web & backend
build:
	@echo "🏗️ Compilando frontend y backend..."
	pnpm build

# 🍎 Compilar nativamente para macOS (.dmg / .zip)
build-mac: build
	@echo "🍏 Compilando aplicación para macOS (.dmg / .zip)..."
	pnpm exec electron-builder --mac

# 🪟 Compilar nativamente para Windows (.exe)
build-win: build
	@echo "🪟 Compilando instalador para Windows (.exe)..."
	pnpm exec electron-builder --win

# 🍏🪟 Compilar macOS y Windows directamente en Mac (sin Docker)
build-desktop: build
	@echo "🍏🪟 Compilando instaladores para macOS y Windows..."
	pnpm exec electron-builder --mac --win

# 🐳 Construir imagen contenedora Docker para Linux packaging
build-docker-image:
	@echo "🐳 Construyendo imagen Docker para Linux packaging..."
	docker build -t $(IMAGE_NAME) -f Dockerfile.builder .

# 🐧 Compilar paquetes de Linux dentro de Docker
dist-linux: build-docker-image
	@echo "🐧 Compilando instaladores para Linux (.AppImage y .deb) con Docker..."
	mkdir -p dist-desktop
	docker run --rm -v "$(PWD)/dist-desktop:/app/dist-desktop" $(IMAGE_NAME) pnpm exec electron-builder --linux

# 🌍 Compilar para TODOS los sistemas (macOS + Windows nativos en Mac + Linux vía Docker)
dist-all: build-desktop dist-linux
	@echo "🎉 ¡Compilación multiplataforma completada para macOS, Windows y Linux!"
	@echo "📁 Revisa la carpeta dist-desktop/ para ver todos los binarios."

# 🧹 Limpiar artefactos compilados
clean:
	@echo "🧹 Limpiando artefactos de compilación..."
	rm -rf dist dist-desktop frontend/dist
