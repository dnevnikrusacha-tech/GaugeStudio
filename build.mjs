import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const read = (p) => readFile(p, 'utf8');
const pack = async (entry) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      minify: true,
      legalComments: 'inline',
      loader: { '.woff2': 'dataurl' },
      target: 'es2022',
      platform: 'browser',
      format: 'iife',
    })
  ).outputFiles[0].text;
const [css, js, licenses] = await Promise.all([
  pack('src/ui.css'),
  pack('src/editor.ts'),
  Promise.all(
    ['three', 'lucide', '@fontsource-variable/onest'].map(
      async (name) => name + '\n' + (await read('node_modules/' + name + '/LICENSE')),
    ),
  ),
]);
const html = `<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Gauge Studio · ТомПрибор</title>
<style>${css}</style></head>
<body><main id="app"></main><dialog id="modal"></dialog>
<div id="toast" role="status"></div>
<noscript>Для редактора нужен JavaScript. Enable JavaScript to edit a gauge.</noscript>
<script>${js.replaceAll('</script', '<\\/script')}</script>
<!-- ${licenses.join('\n').replaceAll('--', '- -')} -->
</body></html>`;
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('dist/index.html', Buffer.byteLength(html), 'bytes');
