import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The preview pane proxies HTTP but drops the WebSocket upgrade, so Vite's HMR
// client can never connect and the console fills with
// "[vite] failed to connect to websocket". Vite injects /@vite/client from an
// internal hook that runs before normal plugins, so this post-enforce plugin
// strips that script and no socket is ever opened.
// Remove this plugin (and restart) if you want HMR back while developing in a
// normal browser.
function stripViteHmrClient() {
  return {
    name: 'nabhacure-strip-vite-hmr-client',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(
        /<script[^>]*\bsrc="[^"]*\/@vite\/client"[^>]*><\/script>\s*/g,
        '',
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), stripViteHmrClient()],
  server: {
    // Forward API calls to the Express backend so the app can use relative
    // "/api/..." URLs in development.
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
