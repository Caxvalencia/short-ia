FROM node:22-bookworm

# Instalar Wine (para compilar exe de Windows) y herramientas de empaquetado de Linux
RUN dpkg --add-architecture i386 && apt-get update && apt-get install -y --no-install-recommends \
    wine \
    wine32 \
    wine64 \
    libwine \
    fonts-wine \
    git \
    zip \
    unzip \
    libarchive-tools \
    dpkg \
    fakeroot \
    rpm \
    && rm -rf /var/lib/apt/lists/*

RUN corepack enable

WORKDIR /app

# Copiar manifiestos e instalar dependencias
COPY package.json pnpm-lock.yaml ./
RUN pnpm install

# Copiar el resto del código fuente
COPY . .

# Comando por defecto: Compilar instaladores de Windows y Linux
CMD ["pnpm", "exec", "electron-builder", "--win", "--linux"]
