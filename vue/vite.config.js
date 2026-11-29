import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "ScrapOS",
        short_name: "ScrapOS",
        start_url: "./",
        display: "standalone",
        background_color: "#101827",
        theme_color: "#101827",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: {
        // Only the built app shell is cached; API calls always go to the network.
        navigateFallbackDenylist: [/^\/api/],
        globPatterns: ["**/*.{js,css,html,svg,ttf}"],
      },
    }),
  ],
});
