import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Where the Express server runs during development
  const apiTarget = env.DEV_API_TARGET || "http://localhost:5000";

  return {
    plugins: [react()],
    server: {
      port: Number(env.DEV_PORT) || 5173,
      // Forward API calls and uploaded images to Express, so the client can
      // use the same relative URLs as in production
      proxy: {
        "/api": apiTarget,
        "/uploads": apiTarget,
      },
    },
  };
});
