// Construit dist/ (fichiers statiques + API PHP). `--zip` ajoute l'archive à déposer dans httpdocs.
import { build } from 'esbuild'; import { cpSync, rmSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
rmSync('dist', { recursive: true, force: true }); cpSync('public', 'dist', { recursive: true, filter: (s) => !s.includes('__pycache__') });
const r = await build({ entryPoints: { app: 'src/app.jsx', style: 'src/style.css' }, bundle: true, splitting: true, format: 'esm', outdir: 'dist/assets/app', entryNames: '[name]-[hash]', chunkNames: 'c-[hash]', minify: true, target: ['es2021', 'safari15'], jsx: 'automatic', jsxImportSource: 'preact', external: ['../fonts/*', '../*.png'], metafile: true, loader: { '.json': 'json' }, legalComments: 'none' });
const out = Object.entries(r.metafile.outputs), f = (n) => out.find(([k, v]) => v.entryPoint === n)[0].replace('dist/', '');
writeFileSync('dist/index.html', readFileSync('src/index.html', 'utf8').replace('%JS%', f('src/app.jsx')).replace('%CSS%', f('src/style.css')));
mkdirSync('dist/admin', { recursive: true }); writeFileSync('dist/admin/index.html', '<!doctype html><meta charset="utf-8"><title>MARQIVO</title><meta http-equiv="refresh" content="0;url=../#/admin"><a href="../#/admin">Administration</a>');
if (process.argv.includes('--zip')) { rmSync('marqivo-site.zip', { force: true }); execFileSync('python3', ['-c', "import shutil;shutil.make_archive('marqivo-site','zip','dist')"]); console.log(existsSync('dist/api/seed/partners.php') ? 'Partenaires inclus dans le ZIP' : 'ATTENTION : aucun partenaire dans le ZIP'); }
for (const [k, v] of out) if (/\.(js|css)$/.test(k)) console.log(k, Math.round(v.bytes / 1024) + ' Ko');
