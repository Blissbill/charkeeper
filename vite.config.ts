import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  server: { watch: { ignored: ["**/.codex/**"] } },
  plugins: [
    VitePWA({
      registerType: "prompt",
      injectRegister: "script-defer",
      includeAssets: ["apple-touch-icon.png"],
      manifest: {
        name: "CharKeeper · Лист персонажа",
        short_name: "CharKeeper",
        lang: "ru",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#064f44",
        background_color: "#faf3e6",
        icons: [192, 512].map((size) => ({
          src: "icon-" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
          purpose: "any",
        })),
      },
      workbox: {
        cacheId: "charkeeper",
        navigateFallback: null,
        globPatterns: ["**/*.{html,js,css,woff,woff2,json,png,webmanifest}"],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: { markdown: ["react-markdown"], storage: ["dexie"] },
      },
    },
  },
});
