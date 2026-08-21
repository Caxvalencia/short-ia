# Short-IA Release & Update Server (VPS)

Servidor autónomo de CI/CD, compilación y distribución privada de actualizaciones para **Short-IA Studio** con validación de licencias de Gumroad y conectividad segura con GitHub privado.

---

## 🛠️ Requisitos en el VPS (Ubuntu/Debian)

1. **Node.js 22+ y pnpm**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs git
   sudo corepack enable
   sudo corepack prepare pnpm@latest --activate
   ```

2. **PM2** (Gestor de procesos):
   ```bash
   sudo npm install -g pm2
   ```

---

## 🚀 Despliegue en el VPS

1. **Subir o clonar este directorio `server-release` en el VPS** (ej. en `/var/www/release-server`):
   ```bash
   cd /var/www/release-server
   pnpm install
   ```

2. **Crear archivo `.env`**:
   ```bash
   cp .env.example .env
   nano .env
   ```
   Configura:
   - `GITHUB_PAT`: Tu Personal Access Token con permiso de lectura de repos.
   - `GUMROAD_ACCESS_TOKEN`: Tu token de API de Gumroad.
   - `GITHUB_WEBHOOK_SECRET`: El secreto que pondrás en GitHub.
   - `ADMIN_API_KEY`: Una clave secreta para lanzar builds manualmente si deseas.

3. **Compilar e iniciar con PM2**:
   ```bash
   pnpm run build
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```

---

## 🌐 Configuración de Nginx para `releases.experimentarium.dev`

Crea o edita `/etc/nginx/sites-available/releases.experimentarium.dev`:

```nginx
server {
    server_name releases.experimentarium.dev;

    # Permitir subida y descarga de binarios grandes sin límite
    client_max_body_size 500M;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Habilitar el sitio y SSL con Certbot:
```bash
sudo ln -s /etc/nginx/sites-available/releases.experimentarium.dev /etc/nginx/sites-enabled/
sudo certbot --nginx -d releases.experimentarium.dev
sudo systemctl reload nginx
```

---

## 🔗 Configurar Webhook en GitHub

1. En tu repositorio `https://github.com/Caxvalencia/short-ia` ve a **Settings** → **Webhooks** → **Add webhook**.
2. **Payload URL**: `https://releases.experimentarium.dev/api/webhook/github`
3. **Content type**: `application/json`
4. **Secret**: El valor que pusiste en `GITHUB_WEBHOOK_SECRET`.
5. **Which events**: Selecciona *"Let me select individual events"* y marca:
   - `Releases`
   - `Branch or tag creation`
   - `Pushes`
6. Guarda el webhook.
