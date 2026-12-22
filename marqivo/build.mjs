// Construit dist/ (fichiers statiques + API PHP). `--zip` ajoute l'archive à déposer dans httpdocs.
import { build } from 'esbuild'; import { cpSync, rmSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
rmSync('dist', { recursive: true, force: true }); cpSync('public', 'dist', { recursive: true, filter: (s) => !s.includes('__pycache__') });
const r = await build({ entryPoints: { app: 'src/app.jsx', style: 'src/style.css' }, bundle: true, splitting: true, format: 'esm', outdir: 'dist/assets/app', entryNames: '[name]-[hash]', chunkNames: 'c-[hash]', minify: true, target: ['es2021', 'safari15'], jsx: 'automatic', jsxImportSource: 'preact', external: ['../fonts/*', '../*.png'], metafile: true, loader: { '.json': 'json' }, legalComments: 'none' });
const out = Object.entries(r.metafile.outputs), f = (n) => out.find(([k, v]) => v.entryPoint === n)[0].replace('dist/', '');
writeFileSync('dist/index.html', readFileSync('src/index.html', 'utf8').replace('%JS%', f('src/app.jsx')).replace('%CSS%', f('src/style.css')));
mkdirSync('dist/admin', { recursive: true }); writeFileSync('dist/admin/index.html', '<!doctype html><meta charset="utf-8"><title>MARQIVO</title><meta http-equiv="refresh" content="0;url=../#/admin"><a href="../#/admin">Administration</a>');
if (process.argv.includes('--zip')) { rmSync('marqivo-site-v5.zip', { force: true }); execFileSync('python3', ['-c', "import shutil;shutil.make_archive('marqivo-site-v5','zip','dist')"]); console.log(existsSync('dist/api/seed/partners.php') ? 'Partenaires inclus dans le ZIP' : 'ATTENTION : aucun partenaire dans le ZIP'); }
for (const [k, v] of out) if (/\.(js|css)$/.test(k)) console.log(k, Math.round(v.bytes / 1024) + ' Ko');

// `--preview` : une page HTML autonome, catalogue d'exemple, sans API ni donnée privée.
if (process.argv.includes('--preview')) {
  const b64 = (p, t) => `data:${t};base64,` + readFileSync('public/assets/' + p).toString('base64'), o = async (e) => (await build({ entryPoints: [e], bundle: true, write: false, minify: true, format: 'iife', outdir: 'x', target: ['es2021'], jsx: 'automatic', jsxImportSource: 'preact', external: ['../fonts/*'] })).outputFiles[0].text;
  const js = (await o('src/app.jsx')).replace(/assets\/([\w-]+\.png)/g, (_, f) => b64(f, 'image/png')).replace(/<\/script/g, '<\\/script'), css = (await o('src/style.css')).replace(/\.\.\/fonts\/([\w-]+\.woff2)/g, (_, f) => b64('fonts/' + f, 'font/woff2'));
  const im = Object.fromEntries(Object.keys(JSON.parse(readFileSync('src/data/media.json'))).map((k) => [k, b64(`img/${k}.jpg`, 'image/jpeg')]));
  writeFileSync('marqivo-apercu.html', `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>MARQIVO, aperçu du nouveau site</title><meta name="claude:search" content="Aperçu du nouveau site MARQIVO : plateforme de réservation de riads, hôtels, transferts et voyages au Maroc. Accueil animé avec un arc marocain, carte interactive, recherche et fiches d'exemple."><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><div id="app"></div><script>window.MQ_PREVIEW=${JSON.stringify(im)}</script><script>${js}</script></body></html>`);
}
