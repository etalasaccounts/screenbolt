import { defineConfig, mergeConfig } from 'vitest/config'
import { databaseUrl } from './tests/database-setup.ts'
import base from './vitest.config.mts'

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
)
