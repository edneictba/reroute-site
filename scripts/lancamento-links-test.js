'use strict';
/* Garante que nenhum HTML/JS/CSS de dist/lancamento aponte para /calculadoras na raiz (404 em produção).
 * Cobre links montados em tempo de execução (ex.: site-nav.js) que a reescrita estática não alcança. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'dist', 'lancamento');
if (!fs.existsSync(root)) { console.error('dist/lancamento ausente: rode npm run build.'); process.exit(1); }
const bad = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(html|js|mjs|css)$/.test(e.name)) continue;
    // ignora linhas de comentário
    const text = fs.readFileSync(p, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    for (const m of text.matchAll(/(["'`(])\/calculadoras(?![a-z0-9_-])/gi)) {
      // comparação de caminho já sem o prefixo /lancamento (site-nav.js) não é link
      if (text.slice(Math.max(0, m.index - 11), m.index) === 'startsWith(') continue;
      bad.push(`${path.relative(root, p)}: ${m[0]}`);
    }
  }
})(root);
if (bad.length) { console.error('Links para /calculadoras fora de /lancamento:\n' + [...new Set(bad)].join('\n')); process.exit(1); }
console.log('Links do /lancamento: nenhuma referência a /calculadoras na raiz — PASS');
