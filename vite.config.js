import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBase = env.REACT_APP_API_BASE_URL || 'https://communication.edulab.in';

  return defineConfig({
    plugins: [react()],
    server: {
      port: 3001,
      proxy: {
        '/api': {
          target: apiBase,
          changeOrigin: true,
        },
        '/v2': {
          target: apiBase,
          changeOrigin: true,
        }
      }
    }
  })
}
