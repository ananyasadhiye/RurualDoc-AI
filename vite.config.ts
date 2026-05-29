import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    tsConfigPaths(),
    tanstackStart({
      server: { entry: "server" },
      serverFns: {
        disableCsrfMiddlewareWarning: true,
      },
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": "/src" },
    dedupe: ["react", "react-dom", "@tanstack/react-router"],
  },
  server: {
    port: 3000,
    host: true,
  },
});
