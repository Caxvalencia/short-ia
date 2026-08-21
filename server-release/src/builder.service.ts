import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import util from 'util';
import { config } from './config';

const execAsync = util.promisify(exec);

export interface BuildStatus {
  isBuilding: boolean;
  lastBuildAt?: string;
  lastVersionBuilt?: string;
  lastError?: string;
  logs: string[];
}

export class BuilderService {
  private static status: BuildStatus = {
    isBuilding: false,
    logs: [],
  };

  public static getStatus(): BuildStatus {
    return this.status;
  }

  private static log(msg: string) {
    const entry = `[${new Date().toISOString()}] ${msg}`;
    console.log(`[Builder] ${msg}`);
    this.status.logs.push(entry);

    if (this.status.logs.length > 500) {
      this.status.logs.shift();
    }
  }

  /**
   * Ejecuta la compilación completa de la aplicación en el VPS.
   */
  public static async runBuild(targetTag?: string): Promise<{ success: boolean; message: string }> {
    if (this.status.isBuilding) {
      return { success: false, message: 'Ya hay una compilación en proceso.' };
    }

    this.status.isBuilding = true;
    this.status.lastError = undefined;
    this.status.logs = [];

    const workspaceDir = config.buildWorkingDir;
    const storageDir = config.releasesStorageDir;

    // Ejecutar en segundo plano de forma asíncrona
    this.executeBuildPipeline(workspaceDir, storageDir, targetTag)
      .then(() => {
        this.status.isBuilding = false;
        this.status.lastBuildAt = new Date().toISOString();
        this.log('✅ Compilación y publicación completada con éxito.');
      })
      .catch((err) => {
        this.status.isBuilding = false;
        this.status.lastError = err instanceof Error ? err.message : String(err);
        this.log(`❌ Error durante la compilación: ${this.status.lastError}`);
      });

    return {
      success: true,
      message: 'Compilación iniciada en segundo plano en el VPS.',
    };
  }

  private static async executeBuildPipeline(
    workspaceDir: string,
    storageDir: string,
    targetTag?: string,
  ) {
    fs.mkdirSync(workspaceDir, { recursive: true });
    fs.mkdirSync(storageDir, { recursive: true });

    const repoAuthUrl = config.githubPat
      ? config.githubRepoUrl.replace('https://', `https://${config.githubPat}@`)
      : config.githubRepoUrl;

    const repoDir = path.join(workspaceDir, 'repo');

    // 1. Clonar o actualizar repositorio
    if (!fs.existsSync(path.join(repoDir, '.git'))) {
      this.log(`Clonando repositorio desde ${config.githubRepoUrl}...`);
      await execAsync(`git clone ${repoAuthUrl} "${repoDir}"`);
    } else {
      this.log('Actualizando repositorio con git fetch y pull...');
      await execAsync(`git -C "${repoDir}" fetch --all --tags`);
    }

    // 2. Checkout de la versión o rama
    if (targetTag) {
      this.log(`Cambiando a tag ${targetTag}...`);
      await execAsync(`git -C "${repoDir}" checkout "${targetTag}"`);
    } else {
      this.log('Cambiando a la rama main y actualizando...');
      await execAsync(`git -C "${repoDir}" checkout main && git -C "${repoDir}" pull origin main`);
    }

    // 3. Instalar dependencias
    this.log('Instalando dependencias con pnpm...');
    await execAsync(`pnpm install`, { cwd: repoDir });
    await execAsync(`pnpm --prefix frontend install`, { cwd: repoDir });

    // 4. Compilar proyecto
    this.log('Compilando frontend, backend y electron...');
    await execAsync(`pnpm run build`, { cwd: repoDir });

    // 5. Empaquetar con electron-builder
    this.log('Empaquetando con electron-builder...');
    await execAsync(`pnpm exec electron-builder --publish never`, {
      cwd: repoDir,
      env: {
        ...process.env,
        CSC_IDENTITY_AUTO_DISCOVERY: 'false',
      },
    });

    // 6. Copiar artefactos a storageDir
    const distDesktop = path.join(repoDir, 'dist-desktop');
    if (!fs.existsSync(distDesktop)) {
      throw new Error(`Carpeta de salida no encontrada: ${distDesktop}`);
    }

    const files = fs.readdirSync(distDesktop);
    this.log(`Copiando ${files.length} archivos generados a ${storageDir}...`);

    for (const file of files) {
      const srcFile = path.join(distDesktop, file);
      const destFile = path.join(storageDir, file);

      if (fs.statSync(srcFile).isFile()) {
        fs.copyFileSync(srcFile, destFile);
        this.log(` -> Publicado: ${file}`);
      }
    }

    // Obtener versión compilada de package.json
    try {
      const pkgJson = JSON.parse(fs.readFileSync(path.join(repoDir, 'package.json'), 'utf-8'));
      this.status.lastVersionBuilt = pkgJson.version;
    } catch {
      // Ignorar si falla lectura
    }
  }
}
