import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  test: {
    environment: 'node',
    // packages/editor belongs to the extension. Its tests run here, because CI runs only the tests of this app.
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', '../../packages/editor/**/*.test.ts'],
    // These need a database. See vitest.database.config.mts.
    exclude: [...configDefaults.exclude, 'src/**/*.queries.test.ts'],
  },
  resolve: {
    alias: [{ find: /^#\//, replacement: `${root}src/` }],
  },
})
