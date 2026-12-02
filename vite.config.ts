import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { staticSite } from './site/seo.ts'

export default defineConfig({ appType: 'mpa', plugins: [react(), staticSite()] })
