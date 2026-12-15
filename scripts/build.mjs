// Build 100% local: o Render só recebe arquivos prontos (minificados e
// pré-comprimidos) e não precisa rodar nada além de `npm ci --omit=dev`.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = 'public';
// public/video/ (o vídeo de como jogar) vem do projeto Remotion em video/, não deste build: fica fora da limpeza.
for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (f !== 'video') fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
fs.mkdirSync(`${OUT}/assets`, { recursive: true });

const entries = { play: 'src/play/main.js', host: 'src/host/main.js', slides: 'src/slides/main.js' };
const result = await build({
  entryPoints: entries,
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['chrome100', 'firefox100', 'safari15'],
  outdir: `${OUT}/assets`,
  entryNames: '[name]-[hash]',
  chunkNames: 'chunk-[hash]',
  assetNames: '[name]-[hash]',
  loader: { '.woff2': 'file' },
  metafile: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});

const outputs = result.metafile.outputs;
const web = (p) => `/${path.relative(OUT, p).split(path.sep).join('/')}`;

function tagsFor(entry) {
  const [file, meta] = Object.entries(outputs).find(([, m]) => m.entryPoint === entry);
  const preloads = meta.imports.filter((i) => i.kind === 'import-statement').map((i) => `<link rel="modulepreload" href="${web(i.path)}">`);
  const fonts = Object.keys(outputs).filter((f) => /rubik-latin-800|bungee/.test(f)).map((f) => `<link rel="preload" href="${web(f)}" as="font" type="font/woff2" crossorigin>`);
  return {
    css: [meta.cssBundle && `<link rel="stylesheet" href="${web(meta.cssBundle)}">`, ...fonts].filter(Boolean).join('\n'),
    js: [...preloads, `<script type="module" src="${web(file)}"></script>`].join('\n'),
  };
}

for (const [page, entry] of [['index.html', entries.play], ['professor.html', entries.host], ['slides.html', entries.slides]]) {
  const t = tagsFor(entry);
  const html = fs.readFileSync(`src/html/${page}`, 'utf8').replace('<!--CSS-->', t.css).replace('<!--JS-->', t.js);
  fs.writeFileSync(`${OUT}/${page}`, html);
}

// Pré-compressão (brotli máximo + gzip) — o servidor só entrega.
let raw = 0;
let br = 0;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
for (const f of walk(OUT)) {
  if (!/\.(js|css|html|svg|json)$/.test(f)) continue;
  const buf = fs.readFileSync(f);
  const b = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } });
  fs.writeFileSync(`${f}.br`, b);
  fs.writeFileSync(`${f}.gz`, zlib.gzipSync(buf, { level: 9 }));
  raw += buf.length;
  br += b.length;
}
for (const [f, m] of Object.entries(outputs)) console.log(`${web(f).padEnd(44)} ${(m.bytes / 1024).toFixed(1).padStart(7)} KB`);
console.log(`\ntotal texto: ${(raw / 1024).toFixed(0)} KB → brotli ${(br / 1024).toFixed(0)} KB`);
