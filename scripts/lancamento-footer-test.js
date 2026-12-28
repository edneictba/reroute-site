'use strict';
// Rodapé único: toda página do /lancamento que tem rodapé deve ter o MESMO rodapé da História (fonte: site-novo/src/partials/site-footer.html),
// com a logomarca apontando para um arquivo que existe no build.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.join(__dirname, '..', 'dist');
const root = path.join(dist, 'lancamento');
assert.ok(fs.existsSync(path.join(root, 'historia/index.html')), 'rode npm run build antes');

const norm = (s) => s.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
const footers = (html) => html.match(/<footer[\s\S]*?<\/footer>/g) || [];
const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) { if (!/^(assets|src|vendor)$/.test(name)) walk(p); } else if (name.endsWith('.html')) files.push(p);
  }
})(root);

const reference = norm(footers(fs.readFileSync(path.join(root, 'historia/index.html'), 'utf8')).pop());
assert.match(reference, /footer-reroute-horizontal\.png/, 'referência com logomarca');
assert.match(reference, /CNPJ nº 67\.892\.806\/0001-02/);

const SEM_RODAPE = new Set(['acesso-interno.html', 'caneta/index.html', 'ebooks/index.html']); // páginas sem rodapé por desenho; incluir aqui exige decisão
let checked = 0;
for (const file of files) {
  const rel = path.relative(root, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  const list = footers(html);
  if (!list.length) { assert.ok(SEM_RODAPE.has(rel), `${rel}: sem rodapé (e não está na lista de páginas sem rodapé)`); continue; }
  assert.ok(!SEM_RODAPE.has(rel), `${rel}: esperava ficar sem rodapé`);
  const last = norm(list[list.length - 1]);
  const unified = last; // calculadoras e demais usam o mesmo caminho da logomarca
  assert.equal(unified, reference, `${rel}: rodapé diferente do da História`);
  const src = last.match(/<img[^>]*src="([^"]+)"/)[1];
  assert.ok(src.startsWith('/lancamento/'), `${rel}: logomarca fora do /lancamento: ${src}`);
  assert.ok(fs.existsSync(path.join(dist, src.split('?')[0].replace(/^\//, ''))), `${rel}: arquivo da logomarca não existe: ${src}`);
  checked++;
}
assert.ok(checked >= 14, `esperava ao menos 14 páginas com rodapé, achei ${checked}`);
// fonte única
assert.ok(fs.existsSync(path.join(__dirname, '..', 'site-novo/src/partials/site-footer.html')));
for (const p of ['index.html', 'app/index.html', 'ebook/index.html', 'historia/index.html', 'para-quem/index.html', 'por-que-existe/index.html']) {
  const src = fs.readFileSync(path.join(__dirname, '..', 'site-novo', p), 'utf8');
  assert.ok(!/<footer/.test(src), `${p}: não pode ter rodapé próprio; use <!--@site-footer-->`);
  assert.ok(src.includes('<!--@site-footer-->'), `${p}: falta o marcador do rodapé`);
}
// O módulo de rodapé das calculadoras (usado na troca de idioma) também deve apontar para a logomarca publicada.
const mod = fs.readFileSync(path.join(dist, 'lancamento/calculadoras/modules/official-footer.mjs'), 'utf8');
assert.ok(!/(?<!\/lancamento\/assets\/images)\/footer-reroute-horizontal\.png/.test(mod) && !mod.includes('/calculadoras/assets/footer-reroute'), 'official-footer.mjs aponta para logomarca inexistente');
assert.ok(mod.includes('/lancamento/assets/images/footer-reroute-horizontal.png'), 'official-footer.mjs sem a logomarca padrão');
console.log(`Rodapé único do /lancamento: ${checked} páginas idênticas à História, logomarca existente — PASS`);
