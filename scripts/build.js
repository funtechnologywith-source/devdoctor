import { build } from 'esbuild';
const common = { bundle: true, minify: true, define: { 'process.env.NODE_ENV': '"production"' } };
await build({
  ...common,
  entryPoints: ['web/main.js'],
  platform: 'browser',
  outfile: 'site/assets/scanner.js',
});
if (!process.argv.includes('--site'))
  await build({
    ...common,
    entryPoints: ['extension/main.js'],
    platform: 'node',
    external: ['vscode'],
    outfile: 'extension/dist/main.cjs',
  });
await import('./pages.js');
