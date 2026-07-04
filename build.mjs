import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
await build({
  entryPoints: [path.join(root, 'src.jsx')],
  bundle: true,
  minify: true,
  outfile: path.join(root, 'bundle.js'),
  format: 'iife',
  target: ['es2020'],
  loader: { '.js': 'jsx', '.jsx': 'jsx' }
});
const [template, css, js] = await Promise.all([
  fs.readFile(path.join(root, 'index.template.html'), 'utf8'),
  fs.readFile(path.join(root, 'style.css'), 'utf8'),
  fs.readFile(path.join(root, 'bundle.js'), 'utf8')
]);
const encodedJs = Buffer.from(js, 'utf8').toString('base64');
const loader = `(0,eval)(atob("${encodedJs}"));`;
const html = template.replace('/*__CSS__*/', css).replace('/*__JS__*/', loader);
await fs.writeFile(path.join(root, 'index.html'), html);
console.log(`Built index.html (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
