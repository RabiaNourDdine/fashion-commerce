import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Only VITE_* variables reach the bundle; they are PUBLIC (the APK can be unpacked).
  envPrefix: 'VITE_',
  build: { outDir: 'dist', sourcemap: false },
});
