import { defineConfig } from 'vite'

// Minimal Vite config - serves index.html which iframes the Next.js app on port 3000
export default defineConfig({
  server: { port: 5173 },
})
