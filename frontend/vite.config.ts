import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      treeshake: {
        // Public entry points only re-export bindings. Follow the bindings that each route uses.
        moduleSideEffects: (id) => /\/src\/features\/[^/]+\/index\.ts$/.test(id.replaceAll('\\', '/')) ? false : undefined,
      },
    },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      'react-redux',
      'lucide-react',
      '@reduxjs/toolkit/query',
      '@reduxjs/toolkit/query/react',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      '@dnd-kit/utilities',
      'qrcode.react',
    ],
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react-redux'],
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

