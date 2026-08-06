# 🗺️ Roadmap de Comercialización: Short-IA

Este documento detalla la estrategia de lanzamiento, modelo de negocio, arquitectura técnica y evolutivos para monetizar **Short-IA** como una **App de Escritorio (Desktop)** y un **SaaS en la Nube (Web)**.

---

## 🎯 Objetivos de Negocio

1. **Fase 1 (App Desktop BYOK):** Lograr tracción inmediata sin costos recurrentes de infraestructura, vendiendo licencias *Lifetime* o Anuales a creadores y agencias técnicas que configuran sus propias API Keys.
2. **Fase 2 (SaaS Web Pro):** Construir ingresos recurrentes mensuales (MRR) ofreciendo una plataforma 100% cloud sin fricción para usuarios no técnicos que consumen créditos por video.

---

## 🗓️ Fases del Roadmap

### 📦 FASE 1: App de Escritorio (Desktop BYOK)
> **Meta:** Cero costos de servidores, margen del 98%, validación rápida de producto.

- [ ] **1.1 Integración de Electron & Build Nativo**
  - Implementar un proceso principal de Electron (`electron/main.ts`) que levante el backend Express de Node.js en background.
  - Empaquetar binarios estáticos de `ffmpeg` (con `libass` para quemado de subtítulos) según plataforma (`macOS arm64/x64`, `Windows x64`).
  - Configurar `electron-builder` para generar distribuibles en `.dmg` (macOS) y `.exe` / `.msi` (Windows).

- [ ] **1.2 Gestión Local de API Keys (BYOK)**
  - Guardar y encriptar en el cliente (mediante `safeStorage` de Electron o `keytar`/`localforage`) las API Keys del usuario (Gemini, OpenAI, ElevenLabs, Pexels, YouTube OAuth).
  - UI de validación de API Keys con pruebas de conexión en tiempo real antes de iniciar un Job.

- [ ] **1.3 Sistema de Licencias y Activación**
  - Integración con **LemonSqueezy / Gumroad / Stripe License API**.
  - Pantalla de activación en la app: validación del `license_key` al iniciar la app.

---

### ☁️ FASE 2: SaaS Web (Plataforma Cloud por Créditos)
> **Meta:** Ingreso Recurrente Mensual (MRR) con experiencia sin fricción (0 configuración de API Keys).

- [ ] **2.1 Arquitectura Serverless / Worker Queues**
  - Separar la API de la capa de renderizado utilizando **BullMQ + Redis**.
  - Desplegar workers de renderizado FFmpeg en VPS deducidos de alto rendimiento (Hetzner / Netcup / AWS EC2).

- [ ] **2.2 Gestión Centralizada de Consumo & API Keys Propias**
  - Proxy interno de APIs para Gemini, OpenAI, ElevenLabs y Pexels.
  - Sistema de cuotas y cálculo de costo por video en tiempo real.

- [ ] **2.3 Sistema de Créditos & Suscripciones (Stripe Billing)**
  - **Plan Starter ($19/mes):** 30 créditos/mes (~1 video/día).
  - **Plan Pro ($49/mes):** 120 créditos/mes (~4 videos/día) + Auto-publicación YouTube.
  - **Plan Agency ($99/mes):** 300 créditos/mes (~10 videos/día) + Canales ilimitados.

---

## 💰 Calculadora de Márgenes (SaaS)

| Plan | Precio / Mes | Créditos (Shorts) | Costo estimado de APIs + Render | Margen Bruto |
| :--- | :--- | :--- | :--- | :--- |
| **Starter** | $19.00 USD | 30 shorts | ~$1.50 USD | **92.1%** ($17.50 USD) |
| **Pro** | $49.00 USD | 120 shorts | ~$5.50 USD | **88.7%** ($43.50 USD) |
| **Agency** | $99.00 USD | 300 shorts | ~$14.00 USD | **85.8%** ($85.00 USD) |

---

## 🔒 Consideraciones de Seguridad y Almacenamiento

- **Desktop:** Eliminación o archivado de temporales en la carpeta de datos de la app (`app.getPath('userData')`).
- **SaaS:** Limpieza automática de clips de audio y B-roll procesados mediante Cron jobs a las 24 horas de generado el video final para mantener el disco controlado.
