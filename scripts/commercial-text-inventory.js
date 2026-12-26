/* Inventário dos textos comerciais do /lancamento (PT, lê dist/lancamento + dicionários). Uso: node scripts/commercial-text-inventory.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'dist', 'lancamento');
const CATS = [
  ['lista-de-espera', /lista de espera|lista de interesse|interessad|próximos lotes|primeiros lotes|lotes de acesso|liberando novos acessos|fila/i],
  ['link-por-email', /(receb\w+|enviar\w*|enviamos|enviaremos)[^.]{0,60}(link|e-?mail)|link[^.]{0,40}e-?mail|por e-?mail/i],
  ['cadastro-obrigatorio', /cadastr\w+[^.]{0,50}(para|antes)|faça seu cadastro|cadastre-se|preencha|formulário/i],
  ['em-breve', /em breve|disponível em breve|previst|ainda não (está|esta)/i],
  ['experiencia-gratuita', /gratuit|grátis|72 horas|experiência inicial/i],
  ['planos-assinatura', /plano|assin|R\$|cobrança|cancelamento|renova/i],
  ['loja', /google play|app store|play store|baixar|download|instalar/i]
];
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(assets|node_modules|vendor)$/.test(e.name)) walk(p); } else if (/\.(html)$/.test(e.name)) files.push(p); } })(root);
const seen = new Set();
const rows = [];
const add = (where, text) => {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length < 4 || t.length > 420) return;
  for (const [cat, re] of CATS) if (re.test(t)) { const k = cat + '|' + where + '|' + t; if (!seen.has(k)) { seen.add(k); rows.push({ cat, where, text: t }); } }
};
for (const f of files) {
  let h = fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ');
  const page = '/' + path.relative(root, f).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '');
  const meta = [...h.matchAll(/<meta[^>]+(?:name|property)="(description|og:description|og:title)"[^>]+content="([^"]*)"/g)];
  meta.forEach((m) => add(page + ' [meta ' + m[1] + ']', m[2]));
  (h.match(/<title>[^<]*/) || []).forEach((t) => add(page + ' [title]', t.replace('<title>', '')));
  for (const m of h.matchAll(/<(h[1-6]|p|li|a|button|span|summary|label|div)\b[^>]*>([^<]{4,420})</g)) add(page, m[2].replace(/&amp;/g, '&').replace(/&nbsp;/g, ' '));
}
// textos montados por JS (cards do e-book) e do formulário (i18n.js)
const offers = fs.readFileSync(path.join(__dirname, '..', 'site-novo/src/scripts/commercial-offers.js'), 'utf8');
for (const m of offers.matchAll(/>([^<>]{4,300})</g)) add('/ebook,/caneta [cards montados por commercial-offers.js]', m[1].replace(/&nbsp;/g, ' '));
const i18n = fs.readFileSync(path.join(__dirname, '..', 'src/scripts/i18n.js'), 'utf8');
const pt = (i18n.match(/pt:\s*\{[\s\S]*?\n  \},?\n/) || [''])[0];
for (const m of pt.matchAll(/'([\w.]+)':\s*'((?:[^'\\]|\\.)*)'/g)) add('home [i18n.js ' + m[1] + ']', m[2].replace(/\\'/g, "'"));
const out = {};
rows.forEach((r) => { (out[r.cat] ||= []).push(r); });
if (process.argv.includes('--md')) {
  for (const [cat] of CATS) {
    console.log(`\n### ${cat} (${(out[cat] || []).length})\n\n| Onde | Texto atual (PT) |\n|---|---|`);
    (out[cat] || []).forEach((r) => console.log(`| ${r.where} | ${r.text.replace(/\|/g, '\\|')} |`));
  }
} else console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length]))));
