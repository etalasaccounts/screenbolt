import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
  resolve: {
    alias: [
      { find: /^#\//, replacement: `${root}src/` },
    ],
  },
});
