/* Inventário dos botões comerciais do /lancamento (lê o dist/lancamento). Uso: node scripts/commercial-inventory.js [--json] */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'dist', 'lancamento');
const pages = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(assets|src|node_modules)$/.test(e.name)) walk(p); } else if (e.name.endsWith('.html')) pages.push(p); } })(root);
const MARK = /cadastro-topo|#planos|\/app\/?#|pay\.kiwify|play\.google|apps\.apple|data-commercial-intent|data-store-link/;
const rows = [];
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const page = '/' + path.relative(root, file).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '');
  for (const m of html.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    if (!MARK.test(m[2])) continue;
    const attr = (n) => (m[2].match(new RegExp(n + '="([^"]*)"')) || [])[1] || '';
    rows.push({ page, label: m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 50) || '(imagem)', href: attr('href'), name: attr('data-analytics-name'), intent: attr('data-commercial-intent'), position: attr('data-commercial-position') });
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else for (const r of rows) console.log([r.page, r.label, r.href, r.name || '-', r.intent || '-'].join(' | '));
