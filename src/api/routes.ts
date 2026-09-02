import { IRouter, Router } from 'express';
import multer from 'multer';

import { ExtensionController } from './controllers/extension.controller';
import { FlowBridgeController } from './controllers/flow-bridge.controller';
import { IdeasController } from './controllers/ideas.controller';
import { JobController } from './controllers/job.controller';
import { LicenseController } from './controllers/license.controller';
import { MediaController } from './controllers/media.controller';
import { SceneController } from './controllers/scene.controller';
import { SettingsController } from './controllers/settings.controller';
import { YoutubeController } from './controllers/youtube.controller';

const router: IRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 250 * 1024 * 1024 },
});

// ──────────────────────────────────────────────
// JOBS
// ──────────────────────────────────────────────
router.post('/jobs', JobController.createJob);
router.post('/jobs/batch', JobController.createBatchJobs);
router.get('/jobs', JobController.listJobs);
router.get('/jobs/:id', JobController.getJob);
router.get('/jobs/:id/logs', JobController.getJobLogs);
router.post('/jobs/:id/continue', JobController.continueJob);
router.delete('/jobs/:id', JobController.deleteJob);
router.post('/jobs/:id/regenerate-script', JobController.regenerateScript);
router.post('/jobs/:id/regenerate-metadata', JobController.regenerateMetadata);
router.post('/jobs/:id/subtitles', JobController.updateSubtitles);

// ──────────────────────────────────────────────
// SCENES & B-ROLL
// ──────────────────────────────────────────────
router.get('/jobs/:id/scenes/:sceneId/media', SceneController.getSceneMedia);
router.get('/jobs/:id/scenes/:sceneId/audio', SceneController.getSceneAudio);
router.post('/jobs/:id/scenes/:sceneId/audio/regenerate', SceneController.regenerateSceneAudio);
router.put('/jobs/:id/scenes/:sceneId', SceneController.updateScene);
router.post('/jobs/:id/scenes/:sceneId/generate-broll-prompt', SceneController.generateBrollPrompt);
router.post('/jobs/:id/scenes/:sceneId/broll/generate-ia', SceneController.generateIaBroll);
router.post('/jobs/:id/scenes/:sceneId/broll', SceneController.assignSceneBroll);
router.post('/jobs/:id/scenes/:sceneId/broll/assign-library', SceneController.assignLibraryMedia);
router.post(
  '/jobs/:id/scenes/:sceneId/broll/upload',
  upload.single('file'),
  SceneController.uploadSceneBroll,
);

// ──────────────────────────────────────────────
// MEDIA, OUTPUT & PROVIDERS
// ──────────────────────────────────────────────
router.get('/output/:id', MediaController.downloadOutput);
router.get('/output', MediaController.listOutputs);
router.get('/output/:id/stream', MediaController.streamOutput);
router.get('/output/:id/stream/clean', MediaController.streamCleanOutput);
router.get('/media/library', MediaController.listMediaLibrary);
router.get('/providers', MediaController.getProviders);
router.get('/bgm', MediaController.listBgm);
router.get('/bgm/search', MediaController.searchBgm);
router.get('/bgm/stream', MediaController.streamBgm);
router.post('/bgm/preview', MediaController.previewBgm);
router.post('/tts/preview', MediaController.previewTts);
router.get('/broll/search', MediaController.searchBroll);
router.post('/ideas/generate', IdeasController.generateIdeas);

// ──────────────────────────────────────────────
// YOUTUBE INTEGRATION & PUBLISHING
// ──────────────────────────────────────────────
router.get('/publish/youtube/status', YoutubeController.getStatus);
router.get('/publish/youtube/auth', YoutubeController.getAuthUrl);
router.get('/publish/youtube/callback', YoutubeController.handleCallback);
router.post('/jobs/:id/publish/youtube', YoutubeController.publishJob);
router.get('/jobs/:id/publish/youtube/status', YoutubeController.getJobStatus);

// ──────────────────────────────────────────────
// FLOW BRIDGE (PROVIDER TASK QUEUE)
// ──────────────────────────────────────────────
router.get('/flow-bridge/pending', FlowBridgeController.getPendingTask);
router.post('/flow-bridge/ack', FlowBridgeController.acknowledgeTask);
router.post('/flow-bridge/complete', FlowBridgeController.completeTask);
router.get('/flow-bridge/status', FlowBridgeController.getStatus);

// ──────────────────────────────────────────────
// CHROME EXTENSION (AGNOSTIC WEB BRIDGE)
// ──────────────────────────────────────────────
router.get('/extension/download', ExtensionController.downloadExtension);
router.get('/extension/info', ExtensionController.getInfo);

// ──────────────────────────────────────────────
// SETTINGS & BACKUPS
// ──────────────────────────────────────────────
router.get('/settings', SettingsController.getSettings);
router.post('/settings', SettingsController.updateSettings);
router.post('/settings/test-key', SettingsController.testKey);
router.get('/settings/master-key', SettingsController.getMasterKey);
router.post('/settings/backup/export', SettingsController.exportBackup);
router.post('/settings/backup/restore', SettingsController.restoreBackup);

// ──────────────────────────────────────────────
// LICENSE (GUMROAD)
// ──────────────────────────────────────────────
router.get('/license/status', LicenseController.getStatus);
router.post('/license/verify', LicenseController.verify);
router.post('/license/deactivate', LicenseController.deactivate);

export default router;
