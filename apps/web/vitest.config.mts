import { configDefaults, defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    // These need a database. See vitest.database.config.mts.
    exclude: [...configDefaults.exclude, 'src/**/*.queries.test.ts'],
  },
  resolve: {
    alias: [
      { find: /^#\//, replacement: `${root}src/` },
    ],
  },
});
