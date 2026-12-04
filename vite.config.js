import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://<user>.github.io/Proposal-create/ in production
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/Proposal-create/' : '/',
  plugins: [react()],
}))
