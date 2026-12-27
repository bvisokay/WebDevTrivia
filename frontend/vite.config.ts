/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The FastAPI dev server (see backend/README). Same-origin in dev so the session cookie just works.
      proxy: { "/api": { target: env.API_TARGET ?? "http://127.0.0.1:8000", changeOrigin: false } }
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      css: false
    }
  }
})
