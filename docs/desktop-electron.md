# 💻 Guía de Arquitectura e Instalación de Desktop App (Electron)

Esta guía explica la integración de **Electron** dentro de **Short-IA** para empaquetar la aplicación como un ejecutable nativo de escritorio (`.dmg` en macOS, `.exe` en Windows, `.AppImage` / `.deb` en Linux).

---

## 🏛️ Arquitectura General

En modo Desktop, la aplicación combina:

1. **Proceso Principal (Electron Main Process):** 
   - Ejecutado por Node.js embebido en Electron (`src/electron/main.ts`).
   - Se encarga de instanciar la ventana de navegador nativa (`BrowserWindow`).
   - Inicializa el servidor Express en background en un puerto dinámico o local (ej. `3030`).
   - Resuelve las rutas binarias de **FFmpeg** nativo empaquetado.
   - Proporciona APIs nativas seguras como `safeStorage` para encriptación de credenciales.

2. **Proceso de Renderizado (Electron Renderer Process):**
   - La aplicación frontend de **Angular 22 (Standalone + Signals)** servida localmente.
   - Interfaz gráfica fluida para creación de guiones, previsualización de audio/video y control del pipeline.

3. **FFmpeg Bundled (Binario Nativo):**
   - En desarrollo: se utiliza la instalación nativa del sistema (`ffmpeg` / `ffmpeg-full`).
   - En producción: `electron-builder` empaqueta la versión binaria estática correspondiente a la arquitectura de la plataforma destino (macOS arm64/x64, Windows x64).

---

## 📁 Estructura de Archivos de Electron

```
short-ia/
├── src/
│   ├── electron/
│   │   ├── main.ts          # Proceso principal de Electron (Bootstrap Express + BrowserWindow)
│   │   └── preload.ts       # Bridge de comunicación segura IPC entre Angular y Electron
│   ├── index.ts             # Servidor Express (API REST)
├── electron-builder.json    # Configuración de empaquetado y distribuciones nativas
```

---

## ⚡ Comandos de Desarrollo y Compilación Desktop

### 1. Iniciar en Modo Desarrollo con Electron
```bash
pnpm dev:electron
```
Este comando:
1. Compila el frontend Angular en modo desarrollo.
2. Inicia el backend API Express.
3. Abre la ventana nativa de Electron conectada a `http://localhost:4200` o `http://localhost:3030`.

### 2. Empaquetar Ejecutable para Producción
```bash
pnpm build:desktop
```
Genera los instaladores optimizados en la carpeta `dist-desktop/`:
- **macOS:** `dist-desktop/Short-IA-0.1.0.dmg`
- **Windows:** `dist-desktop/Short-IA Setup 0.1.0.exe`

---

## 🔐 Gestión de API Keys Seguras (BYOK)

Electron utiliza la API nativa `safeStorage` del sistema operativo (macOS Keychain, Windows DPAPI) para encriptar las credenciales que el usuario ingresa en la aplicación.

Las llaves guardadas encriptadas se leen únicamente en el backend local de la aplicación antes de invocar las APIs de Gemini, OpenAI o ElevenLabs.
