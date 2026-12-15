import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base: the app works at any address, including github.io/<repo>/.
export default defineConfig({ base: './', plugins: [react()] })
