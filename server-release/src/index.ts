import cors from 'cors';
import express, { Request, Response } from 'express';
import { config } from './config';
import { UpdatesController } from './updates.controller';
import { WebhookController } from './webhook.controller';

const app = express();

// Guardar rawBody para la verificación de firmas criptográficas de Webhooks
app.use(
  express.json({
    verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Estado de salud básico
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'short-ia-release-server',
  });
});

// Rutas de Webhook y Construcción (CI/CD en VPS)
app.post('/api/webhook/github', WebhookController.handleGithubWebhook);
app.post('/api/build', WebhookController.handleManualBuild);
app.get('/api/build/status', WebhookController.getBuildStatus);

// Rutas de Distribución de Actualizaciones para Electron
// Soportamos tanto /short-ia/api/updates/... como /api/updates/...
const updateRouter = express.Router();

updateRouter.get('/info', UpdatesController.getLatestInfo);
updateRouter.get('/:filename', UpdatesController.requireLicense, UpdatesController.serveUpdateFile);

app.use('/short-ia/api/updates', updateRouter);
app.use('/api/updates', updateRouter);

// Iniciar servidor
app.listen(config.port, () => {
  console.log(`====================================================`);
  console.log(`🚀 Short-IA Release & Update Server iniciado`);
  console.log(`📡 Puerto: ${config.port}`);
  console.log(`🔗 Base URL: ${config.baseUrl}`);
  console.log(`📦 Directorio de Releases: ${config.releasesStorageDir}`);
  console.log(`====================================================`);
});
