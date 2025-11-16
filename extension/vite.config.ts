import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import path from 'path';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: 'src/background.ts',
        content: 'src/content.ts',
        inject: 'src/inject.ts',
        popup: 'src/popup.ts',
        'ui-overlay': 'src/ui-overlay.ts'
      },
      output: {
        entryFileNames: '[name].js',
        format: 'es'
      }
    }
  },
  plugins: [
    viteStaticCopy({
      targets: [
        {
          src: 'manifest.json',
          dest: '.'
        },
        {
          src: 'src/popup.html',
          dest: '.'
        },
        {
          src: 'icons/*',
          dest: 'icons'
        }
      ]
    })
  ]
});
