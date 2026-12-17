import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

/**
 * The production HTML gets a strict CSP meta tag. Development is left
 * untouched because Vite injects its own HMR client (which needs inline
 * scripts). Deployment headers in public/_headers provide the full policy,
 * including frame-ancestors, which meta tags cannot enforce.
 */
const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "media-src 'self'",
  "form-action 'none'",
  "upgrade-insecure-requests",
].join('; ');

function productionCsp() {
  return {
    name: 'inject-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '</head>',
        `  <meta http-equiv="Content-Security-Policy" content="${CSP}">\n</head>`,
      );
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), productionCsp()],
  build: {
    target: 'es2020',
    cssMinify: 'lightningcss',
    assetsInlineLimit: 2048,
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        manualChunks: undefined,
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
