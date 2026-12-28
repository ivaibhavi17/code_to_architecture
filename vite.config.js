import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'graph-vendor': ['@xyflow/react', 'dagre', 'html-to-image'],
          'monaco-vendor': ['@monaco-editor/react'],
          'doc-vendor': ['jszip', 'mammoth', 'pdfjs-dist'],
        },
      },
    },
  },
})
