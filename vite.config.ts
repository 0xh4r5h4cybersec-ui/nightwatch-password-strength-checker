import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { offlineShell } from './vite.offline.ts'
import { publicSite } from './vite.public-site.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    offlineShell(),
    publicSite(
      process.env.NIGHTWATCH_SITE_URL,
      process.env.NIGHTWATCH_GOOGLE_VERIFICATION,
    ),
    {
      name: 'nightwatch-production-csp',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content:
              "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; connect-src https://api.pwnedpasswords.com; base-uri 'none'; form-action 'none'; object-src 'none'",
          },
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
})
