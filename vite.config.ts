import { defineConfig } from "vite";

// Dev: Vite serves the frontend on :5173 and proxies /api (HTTP + WebSocket)
// to the local Worker (`npm run worker:dev`, wrangler on :8787), so the client
// can always use same-origin URLs. Production is a single Worker origin.
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
