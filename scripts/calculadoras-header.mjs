import fs from 'node:fs';
import path from 'node:path';
// Cabeçalho oficial único: lê o MESMO partial usado pelas páginas de lançamento (site-novo/src/partials/site-header.html),
// sem manter cópia. As páginas de calculadoras ficam na raiz (/calculadoras), então os destinos do menu recebem o prefixo
// /lancamento (mesma reescrita do build do lançamento) e o link Calculadoras permanece em /calculadoras.
const BASE = '/lancamento';
export function officialHeader(root) {
  const source = fs.readFileSync(path.join(root, 'site-novo/src/partials/site-header.html'), 'utf8').trim();
  return source.replace(/\b(href|src|srcset)="([^"]*)"/g, (all, attr, value) => {
    if (attr === 'srcset') return `${attr}="${value.replace(/(^|,\s*)(\/[^\s,]+)/g, (m, lead, url) => `${lead}${BASE}${url}`)}"`;
    if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/calculadoras')) return all;
    return `${attr}="${BASE}${value}"`;
  });
}
// Mesmos arquivos oficiais do cabeçalho (servidos pelo build do lançamento).
export const headerStyles = ['/lancamento/src/styles/language-switcher.css', '/lancamento/src/styles/site-nav.css'];
export const headerScripts = ['/lancamento/src/scripts/i18n-site-dict.js', '/lancamento/src/scripts/i18n.js', '/lancamento/src/scripts/i18n-site.js', '/lancamento/src/scripts/site-nav.js'];
export const headerBootstrap = '/lancamento/src/scripts/i18n-bootstrap.js';
