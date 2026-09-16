# Guía Completa de Firma de Código (macOS & Windows)

Esta guía documenta el proceso completo para firmar y notarizar las aplicaciones de escritorio de **Short-IA Studio** generadas con **Electron** y **`electron-builder`**.

Firmar el código es obligatorio en sistemas modernos para evitar bloqueos del sistema operativo:

- **macOS:** **Gatekeeper** bloquea la app con advertencias como _"La aplicación está dañada y no se puede abrir"_ a menos que esté firmada con un **Developer ID** y **Notarizada** por Apple.
- **Windows:** **Microsoft Defender SmartScreen** muestra _"Windows protegió su PC"_ y **Smart App Control (SAC)** en Windows 11 bloquea directamente la ejecución si el binario no proviene de un editor de confianza o carece de una firma digital válida reconocida.

---

## 1. Comparativa de Opciones y Costos

| Plataforma        | Solución Recomendada                              | Costo Estimado        | Tiempo de Validación | Nivel de Confianza                             |
| :---------------- | :------------------------------------------------ | :-------------------- | :------------------- | :--------------------------------------------- |
| **macOS**         | **Apple Developer Program**                       | $99 USD / año         | 24 - 48 horas        | 100% libre de advertencias Gatekeeper          |
| **Windows**       | **Microsoft Azure Trusted Signing**               | ~$9.99 USD / mes      | 1 - 3 días hábiles   | Cumple con SmartScreen y **Smart App Control** |
| **Windows (Alt)** | Certificado OV/EV en Cloud HSM (SSL.com, Sectigo) | $200 - $450 USD / año | 3 - 7 días hábiles   | Certificado tradicional con token virtual      |

---

## 2. macOS: Apple Developer Program & Notarización

En macOS todo el ecosistema está centralizado por Apple. `electron-builder` automatiza tanto la firma de los binarios como el envío a los servidores de Apple para su notarización.

### Enlaces oficiales:

- Portal de Desarrolladores de Apple: [https://developer.apple.com/](https://developer.apple.com/)
- Notarización con `notarytool`: [Apple Developer Documentation - Notarizing macOS Software](https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution)

---

### Paso a Paso para macOS

#### Paso 1: Inscripción en Apple Developer Program

1. Ingresa en [developer.apple.com/programs/enroll/](https://developer.apple.com/programs/enroll/) e inicia sesión con tu Apple ID.
2. Puedes inscribirte como **Individual** (persona natural, requiere identificación oficial) o como **Organización** (empresa, requiere número D-U-N-S válido).
3. Realiza el pago de la suscripción anual ($99 USD).

#### Paso 2: Generar Certificado "Developer ID Application"

1. Entra a **Certificates, Identifiers & Profiles** en tu cuenta de Apple Developer.
2. En la sección **Certificates**, haz clic en el botón `+`.
3. Selecciona **Developer ID Application** (¡no selecciones "Mac Development" ni "Apple Distribution", ya que esos son solo para Xcode o Mac App Store!).
4. Sigue los pasos para subir tu Solicitud de Firma de Certificado (CSR generado desde la app _Acceso a Llaveros / Keychain Access_ en tu Mac).
5. Descarga el certificado generado (`.cer`) y haz doble clic para instalarlo en tu llavero.

#### Paso 3: Exportar el Certificado a archivo `.p12`

Para que el proceso funcione en entornos CI/CD como GitHub Actions:

1. Abre **Acceso a Llaveros (Keychain Access)** en Mac.
2. Selecciona la pestaña **Mis certificados** (o _Certificados_).
3. Busca tu certificado: `Developer ID Application: Tu Nombre/Empresa (ID_DE_EQUIPO)`.
4. Despliégalo para verificar que contiene su **clave privada**.
5. Haz clic derecho sobre el certificado y selecciona **Exportar...**.
6. Guarda el archivo con formato `.p12` (por ejemplo: `mac-developer-id.p12`) y asígnale una contraseña segura.
7. Convierte el archivo a una cadena en Base64 para guardarlo en los secretos de GitHub:
   ```bash
   base64 -i mac-developer-id.p12 | pbcopy
   ```
   _(El contenido codificado quedará en tu portapapeles)_.

#### Paso 4: Crear App Store Connect API Key (Para Notarización)

La forma moderna y recomendada por Apple para la notarización automatizada (sin exponer tu contraseña personal ni requerir 2FA interactivo) es mediante una clave de API:

1. Ve a [appstoreconnect.apple.com/access/api](https://appstoreconnect.apple.com/access/api).
2. En la pestaña **Keys**, selecciona **Individual Keys** o **Team Keys** y haz clic en `+`.
3. Dale un nombre (ej. `Short-IA Notarization`) y asígnale el rol de **Developer** o **Admin**.
4. Descarga el archivo de clave privada (`AuthKey_XXXXXXXXXX.p8`). _Nota: Apple solo permite descargarlo una sola vez, guárdalo en un lugar seguro_.
5. Copia los siguientes valores:
   - **Key ID:** Código alfanumérico visible en la tabla (ej. `2X9R4266B2`).
   - **Issuer ID:** UUID visible en la parte superior de la página (ej. `57246542-96fe-1a63-e053-0824d011072a`).

#### Paso 5: Archivo de Entitlements (`build/entitlements.mac.plist`)

macOS exige **Hardened Runtime** para notarizar. Electron requiere permisos especiales de memoria para el motor V8/Node.js.
Crea el archivo `build/entitlements.mac.plist` en la raíz del proyecto:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key>
  <true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
  <true/>
  <key>com.apple.security.cs.debugger</key>
  <true/>
  <key>com.apple.security.network.client</key>
  <true/>
  <key>com.apple.security.network.server</key>
  <true/>
  <key>com.apple.security.files.user-selected.read-write</key>
  <true/>
</dict>
</plist>
```

#### Paso 6: Configuración en `electron-builder.json`

En la sección `mac`:

```json
"mac": {
  "category": "public.app-category.video",
  "target": ["dmg", "zip"],
  "icon": "build/icon.png",
  "artifactName": "Short-IA-mac.${ext}",
  "hardenedRuntime": true,
  "gatekeeperAssess": false,
  "entitlements": "build/entitlements.mac.plist",
  "entitlementsInherit": "build/entitlements.mac.plist",
  "notarize": true
}
```

#### Paso 7: Variables de Entorno en GitHub Actions

En GitHub (`Settings > Secrets and variables > Actions`):

- `MAC_CSC_LINK`: Cadena en Base64 de tu archivo `.p12`.
- `MAC_CSC_KEY_PASSWORD`: Contraseña que le asignaste al `.p12`.
- `APPLE_API_KEY`: Contenido o ruta al archivo `AuthKey_XXXXXXXXXX.p8`.
- `APPLE_API_KEY_ID`: Tu Key ID.
- `APPLE_API_ISSUER`: Tu Issuer ID.

---

## 3. Windows: Smart App Control & Azure Trusted Signing

### El cambio normativo en Windows

A partir de **junio de 2023**, el _CA/Browser Forum_ eliminó la emisión de certificados de firma de código en archivos `.pfx` descargables. Las claves privadas ahora deben residir obligatoriamente en un token físico criptográfico (USB con certificación FIPS 140-2 Nivel 2 o superior) o en un servicio de **HSM en la nube (Cloud HSM)**.

### Smart App Control (SAC) en Windows 11

En Windows 11, Microsoft introdujo **Smart App Control (SAC)**:

- Documentación oficial: [Firma de código para Smart App Control](https://learn.microsoft.com/es-es/windows/apps/develop/smart-app-control/code-signing-for-smart-app-control)
- Si una aplicación no está firmada con un certificado reconocido y de confianza de Microsoft, Smart App Control **bloquea completamente la aplicación sin ofrecer al usuario la opción de ignorar la advertencia**.
- **Requisitos de Smart App Control:**
  1. Todos los binarios ejecutables (`.exe`, `.dll`) deben estar firmados digitalmente.
  2. La firma debe incluir una marca de tiempo (**RFC 3161 timestamp**).
  3. La cadena del certificado debe encadenar con una entidad emisora de certificados (CA) de confianza de Microsoft.

---

### La Solución Oficial Recomendada: Microsoft Azure Trusted Signing

Anteriormente conocido como _Azure Code Signing_, **Azure Trusted Signing** es el servicio en la nube totalmente administrado por Microsoft para firma de código seguro.

- Precios oficiales: [Precios de Azure Artifact Signing / Trusted Signing](https://azure.microsoft.com/es-es/pricing/details/artifact-signing/)
  - **Nivel Básico:** **~$9.99 USD / mes**, incluye hasta miles de operaciones de firma mensuales (suficiente para la mayoría de aplicaciones y startups).
  - A diferencia de los certificados tradicionales de $300 a $600 USD al año, se factura mensualmente directamente en tu cuenta de Azure.
- **Ventajas críticas:**
  - Plena confianza nativa en **Windows 11, SmartScreen y Smart App Control**.
  - No requiere comprar dongles USB físicos.
  - Integración directa con pipelines de CI/CD (GitHub Actions, Azure DevOps).
  - Los certificados de corta duración se generan al vuelo bajo demanda; no hay riesgo de filtración de claves privadas `.pfx`.

---

### Paso a Paso para Windows con Azure Trusted Signing

#### Paso 1: Crear el Recurso en el Portal de Azure

1. Ingresa en [portal.azure.com](https://portal.azure.com).
2. Busca el servicio **Trusted Signing** (o _Firma de confianza_).
3. Crea una cuenta de Trusted Signing en una región soportada (por ejemplo, `East US` o `West Europe`).

#### Paso 2: Validación de Identidad (Identity Validation)

1. En tu recurso de Trusted Signing, ve a **Identity Validation**.
2. Solicita una nueva validación:
   - **Organización:** Requiere datos de empresa legalmente constituida.
   - **Individual:** Validación de identidad personal mediante el socio de verificación de Microsoft (por ejemplo, IDverse) con documento de identidad y selfie biométrico.
3. El proceso de verificación toma normalmente entre 1 y 3 días hábiles.

#### Paso 3: Crear el Perfil de Certificado (Certificate Profile)

1. Una vez aprobada tu identidad, crea un **Certificate Profile**.
2. Tipo de perfil: **Public Trust** (Firma de software para distribución pública).

#### Paso 4: Configurar la Aplicación en Microsoft Entra ID (Service Principal)

Para permitir que GitHub Actions firme automáticamente:

1. Registra una aplicación en **Microsoft Entra ID** (App Registrations).
2. Genera un **Client Secret**.
3. En tu recurso de Trusted Signing, asigna el rol **Trusted Signing Certificate Profile Signer** a la aplicación registrada.
4. Anota los siguientes datos:
   - `AZURE_CLIENT_ID`
   - `AZURE_CLIENT_SECRET`
   - `AZURE_TENANT_ID`
   - `AZURE_TRUSTED_SIGNING_ACCOUNT_NAME`
   - `AZURE_TRUSTED_SIGNING_PROFILE_NAME`
   - `AZURE_TRUSTED_SIGNING_ENDPOINT` (ejemplo: `https://eus.codesigning.azure.net/`)

#### Paso 5: Firmar en GitHub Actions con `azure/trusted-signing-action`

La forma más limpia es usar la acción oficial de Microsoft en el job de Windows después de generar el instalador con `pnpm run dist`:

```yaml
- name: Sign Windows Executable & Installer
  uses: azure/trusted-signing-action@v0.5.1
  with:
    azure-tenant-id: ${{ secrets.AZURE_TENANT_ID }}
    azure-client-id: ${{ secrets.AZURE_CLIENT_ID }}
    azure-client-secret: ${{ secrets.AZURE_CLIENT_SECRET }}
    endpoint: https://eus.codesigning.azure.net/
    trusted-signing-account-name: ${{ secrets.AZURE_TRUSTED_SIGNING_ACCOUNT_NAME }}
    certificate-profile-name: ${{ secrets.AZURE_TRUSTED_SIGNING_PROFILE_NAME }}
    files: |
      dist-desktop/*.exe
    file-digest: SHA256
    timestamp-rfc3161: http://timestamp.acs.microsoft.com
    timestamp-digest: SHA256
```

---

## 4. Estrategia de Implementación Recomendada (Roadmap)

Si estás planificando la distribución pública de Short-IA:

```mermaid
flowchart TD
    A[Fase 1: Pruebas Internas] -->|Sin costo| B[Firma Ad-hoc local en Mac / Instrucciones SmartScreen en Windows]
    B --> C[Fase 2: macOS Public Release]
    C -->|Apple Developer $99/año| D[Firma Developer ID + Notarización automática en GitHub Actions]
    D --> E[Fase 3: Windows Public Release]
    E -->|Azure Trusted Signing ~$10/mes| F[Firma con Azure Trusted Signing compatible con Smart App Control]
```

1. **Fase 1 (Inmediata / Gratuita):**
   - Para versiones preliminares o pruebas internas, los usuarios de Mac pueden autorizar la app desde _Ajustes del Sistema > Privacidad y Seguridad > Abrir de todos modos_, y en Windows seleccionando _Más información > Ejecutar de todas formas_.

2. **Fase 2 (macOS Primero):**
   - El proceso de Apple es el más directo y predecible: un solo pago anual de $99 USD y `electron-builder` se encarga de todo el ciclo de notarización.

3. **Fase 3 (Windows con Azure Trusted Signing):**
   - Adoptar **Azure Trusted Signing** es la alternativa más económica, moderna y respaldada por Microsoft para cumplir con **Windows 11 Smart App Control**.
