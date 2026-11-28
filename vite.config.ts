import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          supabase: ['@supabase/supabase-js'],
          'fallback-data': ['./src/data/fallbackSnapshot.json'],
          'tactical-data': [
            './src/data/lineupsData.ts',
            './src/data/sentinelSetupsData.ts',
            './src/data/mapStrategiesData.ts',
            './src/data/agentMeta.ts',
          ],
        },
      },
    },
  },
})
