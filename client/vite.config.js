import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    server: {
      proxy: mode === "development" ? {
        "/api": {
          // Fallback to localhost:3000 if the env variable is missing or empty
          target: env.VITE_LOCAL_BACKEND_URL || 'http://localhost:3000',
          changeOrigin: true,
          secure: false,
        }
      } : {}
    }
  }
})