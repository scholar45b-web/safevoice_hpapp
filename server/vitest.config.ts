import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'mysql://safevoice:safevoice@localhost:3306/safevoice_test',
      JWT_SECRET: 'test-secret',
      UPLOAD_DIR: './.test-uploads',
    },
    fileParallelism: false,
    testTimeout: 20000,
  },
});
