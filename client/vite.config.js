import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// Vercel adds VITE_VERCEL_* build details (git user, commit message, preview URL) to the
// environment. Libraries that read import.meta.env would copy them into the public
// JavaScript, so drop them before Vite loads the environment. Nothing in the app uses them.
for (const key of Object.keys(process.env)) {
  if (key.startsWith('VITE_VERCEL_')) delete process.env[key]
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
