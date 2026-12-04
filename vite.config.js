import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Base path is '/' (Vercel, local). The GitHub Pages workflow sets VITE_BASE=/Proposal-create/
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
})
