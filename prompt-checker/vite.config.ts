import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Added to the built page only: the dev server needs inline scripts for hot reload.
// The page may talk to nothing but the Supabase project.
const csp: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      injectTo: "head-prepend",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content:
          "default-src 'self'; connect-src https://eqlmzylxdzcladdxlljt.supabase.co; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
};

export default defineConfig({
  plugins: [react(), csp],
  // Keeps Vite from picking up the photobooth's PostCSS config one folder up.
  css: { postcss: {} },
});
