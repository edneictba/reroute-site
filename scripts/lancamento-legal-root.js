'use strict';
// Publicação isolada das páginas jurídicas na RAIZ do domínio, sem tocar na Home oficial.
// Desligada por padrão (config/legal-root-publication.json). Nunca altera dist/index.html.
const fs = require('fs');
const path = require('path');

const SITE = 'https://www.reroute.com.br';
// arquivo gerado em dist/lancamento  ->  URLs públicas na raiz (a primeira é a canônica)
const MAP = [
  { from: 'politica-de-privacidade.html', to: ['politica-de-privacidade.html', 'privacidade.html'], canonical: '/privacidade' },
  { from: 'termos-de-uso.html', to: ['termos-de-uso.html'], canonical: '/termos-de-uso' },
  { from: 'aviso-legal.html', to: ['aviso-legal.html'], canonical: '/aviso-legal' },
  { from: 'politica-de-cookies.html', to: ['politica-de-cookies.html'], canonical: '/politica-de-cookies' },
  { from: 'excluir-conta.html', to: ['excluir-conta.html'], canonical: '/excluir-conta' }
];
const CLEAN = new Map([
  ['politica-de-privacidade', '/privacidade'], ['termos-de-uso', '/termos-de-uso'], ['aviso-legal', '/aviso-legal'],
  ['politica-de-cookies', '/politica-de-cookies'], ['excluir-conta', '/excluir-conta']
]);

function readConfig(rootDir) {
  const file = path.join(rootDir, 'config/legal-root-publication.json');
  try { const c = JSON.parse(fs.readFileSync(file, 'utf8')); return { enabled: c.enabled === true, textsApproved: c.textsApproved === true }; }
  catch { return { enabled: false, textsApproved: false }; }
}

function transform(html, canonical) {
  let out = html;
  // links internos entre páginas jurídicas: /lancamento/x.html -> URL limpa da raiz
  out = out.replace(/(["'])(?:https:\/\/www\.reroute\.com\.br)?\/lancamento\/(politica-de-privacidade|termos-de-uso|aviso-legal|politica-de-cookies|excluir-conta)(?:\.html)?(#[^"']*)?\1/g,
    (m, q, name, hash) => `${q}${CLEAN.get(name)}${hash || ''}${q}`);
  // "voltar ao site" aponta para a Home da raiz (que não é alterada)
  out = out.replace(/href="\/lancamento\/"/g, 'href="/"');
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, (m, a, b) => `${a}${SITE}${canonical}${b}`);
  out = out.replace(/(<meta property="og:url" content=")[^"]*(")/, (m, a, b) => `${a}${SITE}${canonical}${b}`);
  return out;
}

const DRAFT = /<p[^>]*\sdata-legal-draft[^>]*>[\s\S]*?<\/p>\s*/g;

// Retorna { emitted: [{url, file}], skipped: true|false }. Não escreve nada se desligado.
function emitLegalRoot({ rootDir, distDir, errors = [], config, targetDir }) {
  const cfg = config || readConfig(rootDir);
  if (!cfg.enabled) return { skipped: true, emitted: [] };
  const lanc = path.join(distDir, 'lancamento');
  const out = targetDir || distDir;
  const emitted = [];
  for (const page of MAP) {
    const src = path.join(lanc, page.from);
    if (!fs.existsSync(src)) { errors.push(`legal-root: página ausente ${page.from}`); continue; }
    let html = fs.readFileSync(src, 'utf8');
    const hasDraft = /\sdata-legal-draft/.test(html);
    if (hasDraft && !cfg.textsApproved) { errors.push(`legal-root: ${page.from} ainda está marcada como "texto em homologação" (textsApproved=false)`); continue; }
    if (hasDraft) html = html.replace(DRAFT, '');
    html = transform(html, page.canonical);
    for (const name of page.to) {
      fs.writeFileSync(path.join(out, name), html);
      emitted.push({ url: '/' + name.replace(/\.html$/, ''), file: name });
    }
  }
  return { skipped: false, emitted };
}

module.exports = { emitLegalRoot, readConfig, transform, MAP };
