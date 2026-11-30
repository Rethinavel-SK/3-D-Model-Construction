import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    hmr: {
      overlay: false, // Prevents full-screen crash overlay on transient esbuild socket drops
    },
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    // Explicit pre-bundling reduces memory spikes in esbuild
    include: [
      'react',
      'react-dom',
      'three',
      '@react-three/fiber',
      '@react-three/drei',
      'zustand',
      'axios',
      'lucide-react',
    ],
  },
  esbuild: {
    legalComments: 'none',
  },
});
