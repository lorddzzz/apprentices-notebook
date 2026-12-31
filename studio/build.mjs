/** Bundles a studio entry into plain JavaScript, so fights run on worker threads without Vite. */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

export async function bundle(root, entry, outDir) {
  const src = (p) => `${root}/src/${p}`;
  await build({
    configFile: false,
    root,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: 'studio-fast-clone',
        enforce: 'pre',
        resolveId(id, from) {
          if (/\/clone$/.test(id) && from?.includes('/src/engine/')) return at('./fastClone.ts');
          // The studio's own code comes from this checkout; the game's from `root`, so one judge can
          // play two versions of the game.
          if (id.startsWith('../src/') && from?.includes('/studio/'))
            return `${src(id.slice(7))}.ts`;
        },
      },
    ],
    define: { __BUILD__: '"studio"' },
    resolve: {
      alias: [
        { find: /^\$engine$/, replacement: src('engine/index.ts') },
        { find: /^\$engine\//, replacement: `${src('engine')}/` },
        { find: /^\$data$/, replacement: src('data/index.ts') },
        { find: /^\$data\//, replacement: `${src('data')}/` },
        { find: /^\$ui\//, replacement: `${src('ui')}/` },
      ],
    },
    build: {
      ssr: entry ?? at('./main.ts'),
      outDir,
      emptyOutDir: true,
      minify: false,
      target: 'node22',
      rollupOptions: { output: { entryFileNames: 'studio.mjs' } },
    },
    ssr: { noExternal: true },
  });
  return `${outDir}/studio.mjs`;
}

// `node studio/build.mjs <game checkout> <out dir>`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [root = process.cwd(), out = 'studio-out'] = process.argv.slice(2);
  await bundle(resolve(root), undefined, resolve(out));
}
