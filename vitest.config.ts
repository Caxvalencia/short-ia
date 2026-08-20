import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '@short-ia/shared/helpers': path.resolve(__dirname, 'src/shared/helpers/index.ts'),
      '@short-ia/shared': path.resolve(__dirname, 'src/shared/app-constants.ts'),
      '@short-ia/shared/': path.resolve(__dirname, 'src/shared/'),
      '@i18n': path.resolve(__dirname, 'src/i18n/index.ts'),
      '@i18n/': path.resolve(__dirname, 'src/i18n/'),
      'node:sqlite': path.resolve(__dirname, 'src/testing/sqlite-stub.ts'),
      sqlite: path.resolve(__dirname, 'src/testing/sqlite-stub.ts'),
    },
  },
});
