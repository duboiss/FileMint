/// <reference types="vitest/config" />
import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    {
      name: "filemint-demo-assets",
      apply: "build",
      writeBundle({ dir }, bundle) {
        if (!dir) return;
        const samples = join(dir, "demo");
        // Tauri packages the entire output directory, including unused public assets.
        if (existsSync(samples)) this.error("Sample files found in the desktop build");
        for (const output of Object.values(bundle)) {
          if (output.type !== "chunk") continue;
          const fixture = output.moduleIds.find((id) => id.includes("/src/demo/"));
          if (fixture) this.error(`Demo module found in the desktop build: ${fixture}`);
        }
      },
    },
  ],
  define: { __FILEMINT_DEMO__: command === "serve" },
  clearScreen: false,
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    setupFiles: ["src/test/setup.ts"],
  },
  build: {
    outDir: "dist",
    // Accommodate the lazy-loaded external pdfjs-dist chunk (~500.1 kB raw / ~150 kB gzip)
    chunkSizeWarningLimit: 550,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "zustand"],
          pdfjs: ["pdfjs-dist"],
        },
      },
    },
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
