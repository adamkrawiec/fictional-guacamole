/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Reads apps/web/.env, .env.local, .env.[mode]. Only VITE_* variables reach the browser bundle,
  // so API_PROXY_TARGET stays a dev-server setting.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Dev only: forward API calls to the Express server so the browser sees a single origin.
      // In production the frontend calls the relative path /api on its own host.
      proxy: {
        "/api": env.API_PROXY_TARGET || "http://localhost:8000",
      },
    },
    test: {
      environment: "jsdom", // a simulated browser: document, window, etc.
      setupFiles: ["./src/test/setup.ts"],
      clearMocks: true,
    },
  };
});
