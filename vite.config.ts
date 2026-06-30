import { defineConfig } from "vite";

// `base: "./"` emits relative asset URLs so the build works on Vercel,
// Netlify, and GitHub Pages (project subpaths) without extra config.
export default defineConfig({
  base: "./",
  build: {
    target: "es2020",
    outDir: "dist",
  },
});
