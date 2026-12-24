import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config.mjs';
import { databaseUrl } from './tests/database-setup.js';

export default mergeConfig(
  { ...base, test: {} },
  defineConfig({
    test: {
      include: ['src/**/*.queries.test.ts'],
      globalSetup: './tests/database-setup.ts',
      // The files share one database, and each test starts by emptying it.
      fileParallelism: false,
      env: { DATABASE_URL: databaseUrl },
    },
  }),
);
