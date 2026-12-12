import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The site is served from https://altitude1111.github.io/HogweedPaths/,
// so dev, preview and the Pages build all use the same base path.
export default defineConfig({
  base: '/HogweedPaths/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
