import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export function offlineShell(): Plugin {
  return {
    name: 'nightwatch-offline-shell',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir)
        throw new Error(
          'NightWatch needs an output directory for its offline shell.',
        )
      const bundled = await readdir(join(dir, 'assets'))
      const assets = [
        'index.html',
        'app.webmanifest',
        'favicon.svg',
        'icon-192.png',
        'icon-512.png',
        ...bundled
          .filter((file) => /\.(?:js|css)$/.test(file))
          .sort()
          .map((file) => `assets/${file}`),
      ]
      const template = await readFile(
        new URL('./src/features/offline/sw.template.js', import.meta.url),
        'utf8',
      )
      const hash = createHash('sha256').update(template)
      const files = await Promise.all(
        assets.map((file) => readFile(join(dir, file))),
      )
      assets.forEach((file, index) => hash.update(file).update(files[index]))
      const globals = `const BUILD_VERSION = ${JSON.stringify(hash.digest('hex').slice(0, 24))};\nconst BUILD_ASSETS = ${JSON.stringify(assets)};\n`
      await writeFile(join(dir, 'sw.js'), globals + template)
    },
  }
}
