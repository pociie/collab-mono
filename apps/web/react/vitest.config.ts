import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const packageRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(packageRoot, 'src'),
      '@shared': path.resolve(packageRoot, '../shared'),
    },
  },
  test: {
    exclude: ['dist/**', 'node_modules/**'],
  },
});
