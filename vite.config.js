import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,       // allows access from network devices
    port: 5173,       // optional, default is 5173
    strictPort: true, // fail if port is already in use
  },
})
