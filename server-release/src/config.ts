import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  baseUrl: process.env.BASE_URL || 'https://releases.experimentarium.dev',
  
  // GitHub Repo & Token
  githubRepoUrl: process.env.GITHUB_REPO_URL || 'https://github.com/Caxvalencia/short-ia.git',
  githubPat: process.env.GITHUB_PAT || '',
  githubWebhookSecret: process.env.GITHUB_WEBHOOK_SECRET || '',

  // Gumroad API
  gumroadAccessToken: process.env.GUMROAD_ACCESS_TOKEN || '',
  gumroadProductPermalink: process.env.GUMROAD_PRODUCT_PERMALINK || 'short-ia',

  // Storage and Build Paths
  releasesStorageDir: process.env.RELEASES_STORAGE_DIR || path.join(process.cwd(), 'data', 'releases', 'short-ia'),
  buildWorkingDir: process.env.BUILD_WORKING_DIR || path.join(process.cwd(), 'data', 'build-workspace'),
  
  // Admin Token para triggers manuales
  adminApiKey: process.env.ADMIN_API_KEY || 'change-me-in-production',
};
