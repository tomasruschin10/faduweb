// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';
import node from '@astrojs/node';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://astro.build/config
export default defineConfig({
  site: 'https://muyapp.com',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  vite: {
    resolve: {
      // Use standard resolution for `react` and `react-dom` so Vite
      // can properly prebundle / transform them for SSR.
      // Avoid forcing aliases to the package folder which may cause
      // the CJS entrypoint to be executed directly.
    },
    plugins: [tailwindcss()],
    // Let Vite treat React normally (externalize for SSR) so Node
    // executes the package's CommonJS entrypoint rather than Vite
    // attempting to evaluate the CJS file in an ESM wrapper.
  },

  integrations: [react()],
  redirects: {
    '/blog/todo-lo-que-necesitas-saber-sobre-abogacia-en-la-uba': '/blog/abogacia-uba-guia-completa',
    '/blog/arquitectura-fadu-uba-guia': '/blog/arquitectura-fadu-uba-guia-completa',
    '/blog/psicologia-uba-guia-completa-2': '/blog/psicologia-uba-guia-completa',
    '/blog/contador-publico-uba-guia': '/blog/como-es-estudiar-contador-publico-en-la-uba',
    '/blog/economia-vs-administracion-uba': '/blog/economia-administracion-contador-uba-diferencias',
  },
  server: {
    host: '0.0.0.0',
    port: 4321
  }
});