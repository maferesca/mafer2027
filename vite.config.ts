import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["icon-2-192.png", "icon-2-512.png", "apple-touch-icon-2.png"],
      manifest: {
        name: "Mafer 2027",
        short_name: "Mafer",
        lang: "es",
        description: "Tu espacio personal de organización",
        theme_color: "#8c2b32",
        background_color: "#f5f5f7",
        display: "standalone",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "icon-2-192.png", sizes: "192x192", type: "image/png" },
          {
            src: "icon-2-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,woff2,webmanifest}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
