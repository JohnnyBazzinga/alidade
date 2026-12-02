import { defineConfig } from 'vite';

// JSX is compiled by Vite's built-in Oxc transform; no plugin (design D1, §12). `base: './'`
// makes every asset path relative, so the built page works when served from any path.
// The build's date and time, in UTC, for the version line (2026-12-02); no git command is run.
const buildUtc = new Date().toISOString();

export default defineConfig({
  define: { __BUILD_UTC__: JSON.stringify(buildUtc) },
  root: '.',
  base: './',
  envDir: '.',
  oxc: { jsx: { runtime: 'automatic' } },
  build: { outDir: 'dist', emptyOutDir: true },
});
