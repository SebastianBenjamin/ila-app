// npm run trees: packs tree-source into assets/tree.html, one file that works offline.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['tree-source/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync(
  'assets/tree.html',
  `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:transparent;-webkit-tap-highlight-color:transparent}</style></head><body><script>${js}</script></body></html>`,
);
