import { resolve } from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Domínio canônico enquanto `modularswiss.com.br` não está apontado (docs/auditoria-fase0-2026-12-16.md, §5 passo 6). */
const DEFAULT_SITE_URL = 'https://modular-swiss.vercel.app'

/**
 * SEO técnico: URL absoluta em canonical, og:url, og:image e JSON-LD (crawlers de compartilhamento
 * não resolvem caminhos relativos) e sitemap.xml gerado no build. Todo host — previews e a duplicata
 * modular-swiss-rsx2 — aponta o canonical para o domínio oficial, sem conteúdo duplicado no índice.
 */
function seo(siteUrl: string): Plugin {
  return {
    name: 'modularswiss-seo',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/incorporadores/', '/host/'].map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n')}
</urlset>
`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *
Allow: /
Disallow: /portal/
Disallow: /obra/

Sitemap: ${siteUrl}/sitemap.xml
`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '')
  if (!/^https:\/\/[^/]+$/.test(siteUrl)) throw new Error(`VITE_SITE_URL inválida: "${siteUrl}" (esperado https://dominio, sem caminho)`)

  return {
    plugins: [react(), tailwindcss(), seo(siteUrl)],
    build: {
      target: 'es2022',
      // three.js/R3F ficam em chunks carregados sob demanda (SceneSlot)
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        // multipágina: site institucional + páginas por público + portal de gestão (/portal/) + acompanhamento de obra (/obra/), bundles independentes
        input: {
          site: resolve(import.meta.dirname, 'index.html'),
          incorporadores: resolve(import.meta.dirname, 'incorporadores/index.html'),
          host: resolve(import.meta.dirname, 'host/index.html'),
          portal: resolve(import.meta.dirname, 'portal/index.html'),
          obra: resolve(import.meta.dirname, 'obra/index.html'),
        },
        output: {
          // runtime compartilhado site/portal com nome legível na análise de bundle (antes saía como "palette")
          manualChunks(id) {
            if (/node_modules\/(react|react-dom|scheduler|motion|framer-motion|motion-dom|motion-utils|lucide-react)\//.test(id)) return 'vendor'
            // núcleo do three.js (sob demanda; só o pacote ESM: dependências CJS do R3F levariam junto os helpers de interop do Rolldown, que o site importa)
            if (/node_modules\/(three)\//.test(id)) return 'engine3d'
          },
        },
      },
    },
  }
})
