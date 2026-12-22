import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

/**
 * O endereço público do site, para a imagem de compartilhamento: as redes só
 * aceitam o endereço inteiro. A Vercel dá o de produção no build.
 */
const ENDERECO_DO_SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'streming-app-five.vercel.app'}`;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      { name: 'endereco-do-site', transformIndexHtml: (html: string) => html.replaceAll('%ENDERECO_DO_SITE%', ENDERECO_DO_SITE) },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: false,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
