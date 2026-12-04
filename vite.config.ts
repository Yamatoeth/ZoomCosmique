import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { securityHeaders } from './site/securityHeaders.ts'
import { staticSite } from './site/seo.ts'

export default defineConfig({ appType: 'mpa', plugins: [react(), staticSite()], preview: { headers: securityHeaders } })
