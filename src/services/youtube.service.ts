import fs from 'fs';
import { google } from 'googleapis';
import path from 'path';
import { logger } from '../utils/logger';
import { getDataDir } from '../utils/paths';
import { configService } from './config.service';

export interface YoutubeCredentials {
  access_token?: string | null;
  refresh_token?: string | null;
  scope?: string;
  token_type?: string | null;
  expiry_date?: number | null;
}

export interface UploadStatus {
  status: 'uploading' | 'success' | 'failed';
  progress: number;
  bytesRead: number;
  totalBytes: number;
  videoId?: string;
  error?: string;
}

export class YoutubeService {
  private oauth2Client: any;
  private credentialsPath: string;
  private uploadsInProgress: Map<string, UploadStatus> = new Map();

  private getRedirectUri(): string {
    const config = configService.getConfig();

    if (config.YOUTUBE_REDIRECT_URI && config.YOUTUBE_REDIRECT_URI.trim()) {
      return config.YOUTUBE_REDIRECT_URI.trim();
    }

    const port = config.PORT || 3030;

    return `http://localhost:${port}/api/publish/youtube/callback`;
  }

  private updateOAuthClient() {
    const config = configService.getConfig();
    const clientId = config.YOUTUBE_CLIENT_ID;
    const clientSecret = config.YOUTUBE_CLIENT_SECRET;
    const redirectUri = this.getRedirectUri();

    const currentCreds = this.oauth2Client?.credentials;
    this.oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

    if (currentCreds && (currentCreds.access_token || currentCreds.refresh_token)) {
      this.oauth2Client.setCredentials(currentCreds);
    }
  }

  constructor() {
    this.credentialsPath = path.join(getDataDir(), 'youtube-credentials.json');
    this.updateOAuthClient();
    this.loadCredentials();
  }

  /**
   * Obtiene el estado actual de la subida de un job.
   */
  getUploadStatus(jobId: string): UploadStatus | null {
    return this.uploadsInProgress.get(jobId) || null;
  }

  /**
   * Carga las credenciales guardadas en el archivo local de configuración.
   */
  private loadCredentials(): void {
    if (fs.existsSync(this.credentialsPath)) {
      try {
        const fileContent = fs.readFileSync(this.credentialsPath, 'utf8');
        const creds = JSON.parse(fileContent) as YoutubeCredentials;
        this.oauth2Client.setCredentials(creds);
        logger.debug('[YoutubeService] Credenciales OAuth2 cargadas exitosamente.');
      } catch (error) {
        logger.error(`[YoutubeService] Error al leer las credenciales OAuth2: ${error}`);
      }
    }
  }

  /**
   * Guarda las credenciales en el archivo local.
   */
  private saveCredentials(creds: YoutubeCredentials): void {
    const dir = path.dirname(this.credentialsPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(this.credentialsPath, JSON.stringify(creds, null, 2), 'utf8');
    logger.info('[YoutubeService] Credenciales OAuth2 guardadas con éxito en disco.');
  }

  /**
   * Comprueba si el servicio está actualmente autenticado.
   */
  isAuthenticated(): boolean {
    const creds = this.oauth2Client.credentials;

    return !!(creds.refresh_token || creds.access_token);
  }

  /**
   * Genera el enlace de autenticación de Google para que el usuario dé su consentimiento.
   */
  getAuthUrl(): string {
    this.updateOAuthClient();

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline', // Muy importante para recibir el refresh_token
      scope: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
      ],
      prompt: 'consent', // Forzar consentimiento para asegurar el refresh_token en cada login de prueba
    });
  }

  /**
   * Intercambia el código de callback por los tokens definitivos.
   */
  async handleCallback(code: string): Promise<void> {
    this.updateOAuthClient();
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);
    this.saveCredentials(tokens);
  }

  /**
   * Limpia las credenciales guardadas en caso de error invalid_grant.
   */
  clearCredentials(): void {
    this.oauth2Client.setCredentials({});

    if (fs.existsSync(this.credentialsPath)) {
      try {
        fs.unlinkSync(this.credentialsPath);
        logger.info('[YoutubeService] Credenciales OAuth2 locales eliminadas por token inválido.');
      } catch (error) {
        logger.error(`[YoutubeService] Error al eliminar el archivo de credenciales: ${error}`);
      }
    }
  }

  /**
   * Obtiene la información básica del canal autenticado (título y descripción).
   */
  async getChannelInfo(): Promise<{ channelName: string } | null> {
    if (!this.isAuthenticated()) return null;

    try {
      const youtube = google.youtube({
        version: 'v3',
        auth: this.oauth2Client,
      });

      const response = await youtube.channels.list({
        part: ['snippet'],
        mine: true,
      });

      const channel = response.data.items?.[0];

      if (channel && channel.snippet) {
        return {
          channelName: channel.snippet.title ?? 'Canal de YouTube',
        };
      }

      return null;
    } catch (error) {
      logger.error(`[YoutubeService] Error al obtener información del canal: ${error}`);

      if (String(error).includes('invalid_grant')) {
        this.clearCredentials();
      }

      return null;
    }
  }

  /**
   * Sube un video de forma asíncrona a YouTube.
   *
   * @param videoPath Ruta local al archivo de video (.mp4)
   * @param metadata Título, descripción y tags del video
   * @param jobId ID del trabajo para trazabilidad de logs
   */
  async uploadVideo(
    videoPath: string,
    metadata: { title: string; description: string; tags?: string[] },
    jobId: string,
  ): Promise<{ success: boolean; videoId?: string; error?: string }> {
    if (!this.isAuthenticated()) {
      logger.warn(
        `[YoutubeService] [Job:${jobId.substring(0, 8)}] Intento de subida sin autenticar.`,
      );

      const err = 'No autenticado. Por favor inicia sesión mediante OAuth2.';
      this.uploadsInProgress.set(jobId, {
        status: 'failed',
        progress: 0,
        bytesRead: 0,
        totalBytes: 0,
        error: err,
      });

      return { success: false, error: err };
    }

    if (!fs.existsSync(videoPath)) {
      logger.error(
        `[YoutubeService] [Job:${jobId.substring(0, 8)}] Archivo de video no encontrado en: ${videoPath}`,
      );

      const err = `El archivo de video no existe en: ${videoPath}`;
      this.uploadsInProgress.set(jobId, {
        status: 'failed',
        progress: 0,
        bytesRead: 0,
        totalBytes: 0,
        error: err,
      });

      return { success: false, error: err };
    }

    const videoSize = fs.statSync(videoPath).size;
    this.uploadsInProgress.set(jobId, {
      status: 'uploading',
      progress: 0,
      bytesRead: 0,
      totalBytes: videoSize,
    });

    try {
      logger.info(
        `[YoutubeService] [Job:${jobId.substring(0, 8)}] Iniciando la subida del video a YouTube: "${metadata.title}"`,
      );

      const youtube = google.youtube({
        version: 'v3',
        auth: this.oauth2Client,
      });

      const response = await youtube.videos.insert(
        {
          part: ['snippet', 'status'],
          requestBody: {
            snippet: {
              title: metadata.title.slice(0, 100), // Límite de 100 caracteres
              description: metadata.description,
              tags: metadata.tags,
              categoryId: '22', // People & Blogs
              defaultLanguage: 'es',
            },
            status: {
              privacyStatus: 'private', // Privado por defecto para revisión manual
              selfDeclaredMadeForKids: false,
            },
          },
          media: {
            body: fs.createReadStream(videoPath),
          },
        },
        {
          // Habilitar subidas con reanudación y progreso de red
          onUploadProgress: (evt) => {
            const progressVal = Number(((evt.bytesRead / videoSize) * 100).toFixed(2));
            this.uploadsInProgress.set(jobId, {
              status: 'uploading',
              progress: progressVal,
              bytesRead: evt.bytesRead,
              totalBytes: videoSize,
            });
            logger.info(
              `[YoutubeService] [Job:${jobId.substring(0, 8)}] Progreso de subida: ${progressVal}% (${evt.bytesRead}/${videoSize} bytes)`,
            );
          },
        },
      );

      const videoId = response.data.id;
      if (videoId) {
        logger.info(
          `[YoutubeService] [Job:${jobId.substring(0, 8)}] ¡Video subido con éxito! YouTube ID: ${videoId}`,
        );

        this.uploadsInProgress.set(jobId, {
          status: 'success',
          progress: 100,
          bytesRead: videoSize,
          totalBytes: videoSize,
          videoId,
        });

        return { success: true, videoId };
      }

      throw new Error('La respuesta de YouTube no devolvió un ID de video válido.');
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      logger.error(
        `[YoutubeService] [Job:${jobId.substring(0, 8)}] Error al subir el video: ${errMsg}`,
      );

      if (errMsg.includes('invalid_grant')) {
        this.clearCredentials();
      }

      this.uploadsInProgress.set(jobId, {
        status: 'failed',
        progress: 0,
        bytesRead: 0,
        totalBytes: videoSize,
        error: errMsg,
      });

      return { success: false, error: errMsg };
    }
  }
}
