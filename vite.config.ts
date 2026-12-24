import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
// Set by the GitHub workflow. Link previews need a full address for the picture.
const site = process.env.SITE_URL?.replace(/\/?$/, "/");

export default defineConfig({
  root: at("./src"),
  publicDir: at("./public"),
  // Relative addresses: the site works at username.github.io/any-repository/ and at a domain root.
  base: "./",
  resolve: { alias: { "@": at("./src") } },
  build: { outDir: at("./dist"), emptyOutDir: true, assetsDir: "site/assets" },
  plugins: [react(), {
    name: "link-preview",
    transformIndexHtml: () => site ? [
      { tag: "meta", attrs: { property: "og:url", content: site }, injectTo: "head" },
      { tag: "meta", attrs: { property: "og:image", content: `${site}site/og.png` }, injectTo: "head" },
      { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" }, injectTo: "head" },
    ] : [],
  }],
});
