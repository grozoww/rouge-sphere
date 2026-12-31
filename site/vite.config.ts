import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { lettering } from './lettering';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The page around the game, for GitHub Pages. The game itself is built into dist/play, see `build:site`. */
export default defineConfig({
  root: here('.'), base: './',
  server: { port: 5175, fs: { allow: [here('..')] } },
  build: { outDir: here('../dist'), emptyOutDir: true },
  plugins: [{ name: 'lettering', transformIndexHtml: (html) => html.replace(/<!--lettering:([A-Z ]+)-->/g, (_, text: string) => lettering(text)) }],
});
