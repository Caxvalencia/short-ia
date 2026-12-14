# Guía de Desarrollo y Contribuciones — Short-IA

Esta guía reúne los pasos para levantar el entorno local, ejecutar pruebas, compilar la app de escritorio, contribuir con Pull Requests y publicar nuevas versiones semánticas con **GitHub Actions**.

---

## 🛠️ Requisitos Previos

- **Node.js** `>= 22.0.0`
- **pnpm** `>= 9.0.0`
- **Git**
- **FFmpeg completo (con `libass`)** — necesario para quemar subtítulos estilizados:
  ```bash
  # macOS
  brew uninstall ffmpeg
  brew install ffmpeg-full
  brew link --overwrite --force ffmpeg-full
  ```
- _(Opcional)_ **Docker** — solo si necesitas compilar instaladores de Linux localmente (`make dist-linux`).

---

## 🚀 Entorno de Desarrollo Local

```bash
# 1. Instalar dependencias de la raíz y del frontend Angular
pnpm install && pnpm --prefix frontend install

# 2. Crear archivo de entorno local con valores por defecto
cp .env.example .env

# 3. Iniciar Backend API (:3030) + Frontend Angular (:4200)
pnpm dev
```

Otros comandos útiles durante el desarrollo:

| Comando                | Descripción                                                      |
| :--------------------- | :--------------------------------------------------------------- |
| `pnpm dev:backend`     | Solo el API Express con recarga en caliente                      |
| `pnpm dev:frontend`    | Solo la app Angular (`http://localhost:4200`)                    |
| `pnpm dev:electron`    | Backend + Frontend + ventana de Electron                         |
| `pnpm build:extension` | Empaqueta la extensión de Chrome (`dist/short-ia-extension.zip`) |
| `pnpm lint`            | Ejecuta ESLint sobre `src/`                                      |
| `pnpm format`          | Formatea el código con Prettier                                  |
| `pnpm test`            | Ejecuta la suite de tests unitarios (Vitest)                     |
| `pnpm test:watch`      | Ejecuta Vitest en modo observador                                |

> **Nota sobre secretos:** las API keys (Gemini, OpenAI, ElevenLabs, Pexels, etc.) **no** van en `.env`; se configuran dentro de la app (sección _Configuración_) y se guardan cifradas en SQLite. Nunca subas `.env`, `data/`, `*.db`, `*.secret` ni credenciales OAuth al repositorio.

---

## 🏗️ Compilación para Producción

```bash
# Compila frontend (Angular), extensión de Chrome, backend (TypeScript), preload y recursos
pnpm build

# Inicia el servidor de producción en el puerto 3030
pnpm start
```

### Empaquetado de Escritorio Local (Makefile)

| Comando              | Descripción                                          |
| :------------------- | :--------------------------------------------------- |
| `make build`         | Compila frontend y backend (`pnpm build`)            |
| `make build-mac`     | Genera instaladores para macOS (`.dmg` y `.zip`)     |
| `make build-win`     | Genera instalador para Windows (`.exe`)              |
| `make build-desktop` | Genera macOS + Windows en tu Mac                     |
| `make dist-linux`    | Genera `.AppImage` y `.deb` para Linux usando Docker |
| `make dist-all`      | Compila para macOS, Windows y Linux                  |
| `make clean`         | Elimina `dist/`, `dist-desktop/` y `frontend/dist/`  |

> **Seguridad en empaquetado:** [electron-builder.json](electron-builder.json) empaqueta `.env.example` renombrado a `.env` en `extraResources`, así que tu `.env` local con secretos nunca se incluye dentro de los instaladores.

---

## 🏷️ Versionado Semántico y Releases (CI/CD)

El proyecto usa **Semantic Versioning** (`MAJOR.MINOR.PATCH`) con tags `v*` (ej. `v0.1.9`, `v0.2.0`, `v1.0.0`).

El flujo de **GitHub Actions** ([.github/workflows/desktop-build.yml](.github/workflows/desktop-build.yml)) se ejecuta **únicamente**:

- Cuando se sube un tag con prefijo **`v*`** (genera los binarios de macOS, Windows y Linux y crea el **GitHub Release** automáticamente con `latest*.yml`, `.blockmap`, instaladores y `resources-pack.zip`).
- O manualmente desde la pestaña _Actions → Build desktop apps → Run workflow_.

> Los pushes normales a `main` y los Pull Requests **no** disparan compilaciones multiplataforma.

### Comandos automatizados (Makefile)

Antes de lanzar una versión, asegúrate de tener todos tus cambios confirmados (`git status` limpio):

| Comando                          | Qué hace                                                                                       |
| :------------------------------- | :--------------------------------------------------------------------------------------------- |
| `make version`                   | Muestra la versión actual de `package.json`                                                    |
| `make changelog`                 | Regenera `CHANGELOG.md` para la versión actual                                                 |
| `make release`                   | Incrementa **patch** (`v0.1.9 → v0.1.10`), actualiza changelog, commitea, etiqueta y hace push |
| `make release-minor`             | Incrementa **minor** (`v0.1.9 → v0.2.0`), actualiza changelog, commitea, etiqueta y hace push  |
| `make release-major`             | Incrementa **major** (`v0.1.9 → v1.0.0`), actualiza changelog, commitea, etiqueta y hace push  |
| `make release-set VERSION=1.2.3` | Publica una versión semántica específica (`v1.2.3`)                                            |

Internamente, estos comandos ejecutan [scripts/release.sh](scripts/release.sh), que:

1. Verifica que no existan cambios sin confirmar en Git.
2. Actualiza la versión en `package.json`, `frontend/package.json` y `extension/manifest.json`.
3. Ejecuta `scripts/generate-changelog.js` para actualizar `CHANGELOG.md`.
4. Crea el commit `chore(release): vX.Y.Z` y el tag anotado `vX.Y.Z`.
5. Sube `main` y el tag `vX.Y.Z` a GitHub, lo cual dispara automáticamente el build y publicación del Release.

### Checklist rápido antes de un release

1. Ejecutar `pnpm test` y verificar que pasen todos los tests.
2. Ejecutar `npx tsc --noEmit && npx tsc -p tsconfig.preload.json --noEmit`.
3. Confirmar que el working tree esté limpio (`git status`).
4. Lanzar `make release` (o `make release-minor`, `make release-major`, `make release-set VERSION=X.Y.Z`).
5. Revisar la ejecución en la pestaña **Actions** y verificar que el **Release** incluya los instaladores, `resources-pack.zip` y los archivos `latest*.yml`.

---

## 🤝 Cómo Contribuir

1. Haz un **fork** del repositorio y crea una rama desde `main`:
   ```bash
   git checkout -b feat/mi-mejora
   ```
2. Usa **Conventional Commits** en tus mensajes de commit (el generador de changelog depende de este formato):
   - `feat:` nueva funcionalidad (`minor`)
   - `fix:` corrección de bug (`patch`)
   - `docs:` documentación
   - `chore:` mantenimiento, dependencias o configuración
   - `refactor:` cambios internos sin alterar comportamiento
   - `test:` pruebas unitarias o de integración
3. Asegúrate de pasar `pnpm lint`, `pnpm test` y la verificación de tipos antes de abrir tu PR.
4. Abre un **Pull Request** describiendo claramente qué cambia, por qué y cómo probarlo.
