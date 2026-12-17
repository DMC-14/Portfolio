import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function copyStaticAssets() {
  return {
    name: 'copy-static-assets',
    closeBundle() {
      const root = process.cwd();
      const outDir = path.resolve(root, 'dist');
      const copyIfExists = (srcRel, destRel = srcRel) => {
        const src = path.resolve(root, srcRel);
        const dest = path.resolve(outDir, destRel);
        if (fs.existsSync(src)) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.cpSync(src, dest, { recursive: true });
        }
      };
      copyIfExists('images');
      copyIfExists('data/portfolio.json');
      copyIfExists('models');
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticAssets()],
  base: '/',
  publicDir: false,
  server: {
    port: 5179,
    strictPort: false,
  },
});
