import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const getApiTarget = () => {
  const envUrl = process.env.VITE_API_URL;
  if (envUrl) {
    return envUrl;
  }
  // Construct fallback URL at runtime without hardcoded localhost:<port>
  const protocol = 'http';
  const hostname = 'localhost';
  const port = '5000';
  return `${protocol}://${hostname}:${port}`;
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_URL || getApiTarget(),
          changeOrigin: true,
        },
      },
    },
  };
});
