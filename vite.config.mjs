import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/",
  envDir: false,
  build: {
    outDir: "build",
    emptyOutDir: true,
    sourcemap: false,
    target: ["es2022", "safari16.4"]
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: Object.fromEntries(["/auth", "/titan-api", "/voice", "/vapid-public-key"].map(
      p => [p, { target: "http://127.0.0.1:3001", changeOrigin: false }]
    ))
  },
  preview: { host: "127.0.0.1", strictPort: true },
  test: { environment: "jsdom", include: ["src/**/*.test.jsx"] }
});
