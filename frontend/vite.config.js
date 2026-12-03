import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    hmr: {
      clientPort: 5173,
    },
    warmup: {
      clientFiles: [
        "./src/main.jsx",
        "./src/App.jsx",
        "./src/pages/Landing.jsx",
        "./src/pages/Docs.jsx",
      ],
    },
  },
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  build: {
    target: ["chrome109", "edge109", "firefox115", "safari16"],
    cssTarget: ["chrome109", "edge109", "firefox115", "safari16"],
    cssCodeSplit: true,
    modulePreload: {
      polyfill: false,
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/react-router")
          ) {
            return "vendor";
          }
          if (id.includes("node_modules/maplibre-gl/")) {
            return "maplibre";
          }
          if (id.includes("node_modules/react-icons/")) {
            return "icons";
          }
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./test/setup.js",
    include: ["test/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
  },
});
