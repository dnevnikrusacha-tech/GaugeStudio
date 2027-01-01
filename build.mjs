import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const read = (p) => readFile(p, 'utf8');
const pkg = JSON.parse(await read('package.json'));
const repo = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
const site = pkg.author.url;
const page = pkg.homepage;
const logo = (await readFile('docs/tompribor.png')).toString('base64');
const description = 'Gauge Studio от «ТомПрибора» — редактор шкал манометров с пересчётом давления, 3D-моделью и экспортом SVG, PNG, GLB и PDF.';
const developer = {
  '@type': 'Organization', '@id': site + '#organization', name: 'ТомПрибор',
  alternateName: 'TomPribor', legalName: 'ООО ТПК «ТомПрибор»',
  url: site, logo: page + 'tompribor.png',
};
const metadata = {
  '@context': 'https://schema.org',
  '@graph': [
    developer,
    {
      '@type': 'WebApplication', '@id': page + '#app', name: 'Gauge Studio', url: page,
      author: { '@id': developer['@id'] }, publisher: { '@id': developer['@id'] },
      description, inLanguage: ['ru', 'en'], softwareVersion: pkg.version,
      applicationCategory: 'DesignApplication', operatingSystem: 'Any',
      browserRequirements: 'JavaScript. WebGL 2 for 3D preview.',
      screenshot: page + 'preview.png', isAccessibleForFree: true,
      downloadUrl: repo + '/releases/download/v' + pkg.version + '/GaugeStudio.html',
    },
    {
      '@type': 'SoftwareSourceCode', '@id': repo + '#source', name: 'Gauge Studio',
      codeRepository: repo, programmingLanguage: 'TypeScript',
      author: { '@id': developer['@id'] }, targetProduct: { '@id': page + '#app' },
    },
  ],
};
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
<title>Gauge Studio — редактор манометров | ТомПрибор · TomPribor</title>
<meta name="author" content="ООО ТПК «ТомПрибор» (TomPribor)">
<meta name="description" content="${description}">
<link rel="canonical" href="${page}">
<link rel="author" href="${site}">
<meta property="og:type" content="website">
<meta property="og:title" content="Gauge Studio · ТомПрибор">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${page}">
<meta property="og:image" content="${page}preview.png">
<script type="application/ld+json">${JSON.stringify(metadata)}</script>
<style>${css}</style></head>
<body><main id="app">
<a href="${site}"><img id="companyLogo" width="174" height="23" alt="ТомПрибор" src="data:image/png;base64,${logo}"></a>
<h1>Gauge Studio — редактор шкал манометров</h1>
<p>Разработчик — <a href="${site}">ООО ТПК «ТомПрибор»</a>, Томск. <a href="${site}catalog/">Каталог приборов</a></p>
<p lang="en">Gauge Studio by <a href="${site}">TomPribor</a> is a pressure gauge dial editor with unit conversion and 3D preview. <a href="${repo}">Source code on GitHub</a></p>
</main><dialog id="modal"></dialog>
<div id="toast" role="status"></div>
<noscript>Для редактора нужен JavaScript. Enable JavaScript to edit a gauge.</noscript>
<script>${js.replaceAll('</script', '<\\/script')}</script>
<!-- ${licenses.join('\n').replaceAll('--', '- -')} -->
</body></html>`;
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('dist/index.html', Buffer.byteLength(html), 'bytes');
