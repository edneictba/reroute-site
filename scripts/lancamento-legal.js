'use strict';
// Estrutura compartilhada das páginas jurídicas do /lancamento.
// Cada página traz marcadores (<!--@legal-head-->, <!--@legal-header-->, <!--@legal-footer-->)
// substituídos aqui pelos parciais de site-novo/src/partials/. Texto jurídico não é tocado.
const fs = require('fs');
const path = require('path');

const PAGES = ['politica-de-privacidade.html', 'termos-de-uso.html', 'aviso-legal.html', 'politica-de-cookies.html', 'excluir-conta.html'];
const MARKERS = { head: '<!--@legal-head-->', header: '<!--@legal-header-->', footer: '<!--@legal-footer-->' };

function applyLegalShell({ outDir, overlayDir, errors }) {
  const partial = (n) => fs.readFileSync(path.join(overlayDir, 'src/partials', `legal-${n}.html`), 'utf8').trim();
  const parts = { head: partial('head'), header: partial('header'), footer: partial('footer') };
  for (const page of PAGES) {
    const file = path.join(outDir, page);
    if (!fs.existsSync(file)) { errors.push(`legal: página ausente ${page}`); continue; }
    let html = fs.readFileSync(file, 'utf8');
    for (const k of Object.keys(MARKERS)) {
      const n = html.split(MARKERS[k]).length - 1;
      if (n !== 1) { errors.push(`legal: ${page} esperava 1 marcador ${MARKERS[k]}, achou ${n}`); continue; }
      html = html.replace(MARKERS[k], () => parts[k]);
    }
    fs.writeFileSync(file, html);
  }
}

// Cabeçalho único (menu) compartilhado pelas páginas de lançamento: site-novo/src/partials/site-header.html
const HEADER_MARKER = '<!--@site-header-->';
const HEADER_PAGES = ['index.html', 'app/index.html', 'ebook/index.html', 'historia/index.html', 'para-quem/index.html', 'por-que-existe/index.html'];
function applySiteHeader({ outDir, overlayDir, errors }) {
  const header = fs.readFileSync(path.join(overlayDir, 'src/partials/site-header.html'), 'utf8').trim();
  for (const page of HEADER_PAGES) {
    const file = path.join(outDir, page);
    if (!fs.existsSync(file)) { errors.push('header: página ausente ' + page); continue; }
    const html = fs.readFileSync(file, 'utf8');
    const n = html.split(HEADER_MARKER).length - 1;
    if (n !== 1) { errors.push('header: ' + page + ' esperava 1 marcador, achou ' + n); continue; }
    fs.writeFileSync(file, html.replace(HEADER_MARKER, () => header));
  }
}

// Rodapé único (fonte: site-novo/src/partials/site-footer.html), igual ao da página História, em todas as páginas
// de lançamento que têm rodapé (inclusive as jurídicas, cujo partial legal-footer apenas referencia este marcador).
const FOOTER_MARKER = '<!--@site-footer-->';
const FOOTER_PAGES = [...HEADER_PAGES, ...PAGES];
function applySiteFooter({ outDir, overlayDir, errors }) {
  const footer = fs.readFileSync(path.join(overlayDir, 'src/partials/site-footer.html'), 'utf8').trim();
  for (const page of FOOTER_PAGES) {
    const file = path.join(outDir, page);
    if (!fs.existsSync(file)) { errors.push('footer: página ausente ' + page); continue; }
    const html = fs.readFileSync(file, 'utf8');
    const n = html.split(FOOTER_MARKER).length - 1;
    if (n !== 1) { errors.push('footer: ' + page + ' esperava 1 marcador, achou ' + n); continue; }
    fs.writeFileSync(file, html.replace(FOOTER_MARKER, () => footer));
  }
}

// Estilo-base do rodapé padrão, carregado por último em toda página (inclusive calculadoras) que tem o rodapé.
function applyFooterStyle({ outDir, listFiles, errors }) {
  const link = '<link rel="stylesheet" href="/src/styles/rodape-padrao.css">';
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html' || /[\\/]src[\\/]partials[\\/]/.test(file)) continue;
    let html = fs.readFileSync(file, 'utf8');
    if (!/<footer class="footer">/.test(html) && !/footer-reroute-horizontal/.test(html)) continue;
    if (html.includes('rodape-padrao.css')) continue;
    const anchor = /<\/head>/i.test(html) ? /<\/head>/i : /<body[\s>]/i;
    if (!anchor.test(html)) { errors.push('footer: sem ponto de inserção em ' + file); continue; }
    fs.writeFileSync(file, html.replace(anchor, (m) => link + m));
  }
}

function cleanPartials({ outDir }) {
  fs.rmSync(path.join(outDir, 'src/partials'), { recursive: true, force: true });
}
// Analytics próprio em TODAS as páginas HTML do /lancamento (jurídicas, /ebook, /caneta, /ebooks...).
// O coletor só envia com consentimento; páginas sem o banner de cookies (ex.: /ebooks) recebem o mesmo script de consentimento.
function applyAnalytics({ outDir, listFiles, errors }) {
  const analytics = '<script src="/src/scripts/analytics.js" defer></script>';
  const commercial = '<script src="/src/scripts/commercial-config.js"></script><script src="/src/scripts/commercial-links.js" defer></script>';
  const consent = '<script src="/src/scripts/meta-pixel-consent.js" defer></script>';
  // Páginas de caneta/GLP-1/saúde: o navegador envia só a origem como referrer ao sair delas, para que nenhuma
  // ferramenta de terceiros em outra página receba a URL temática. (O Meta Pixel já fica suspenso nelas.)
  const SENSITIVE = new Set(['ebook/index.html', 'ebooks/index.html', 'caneta/index.html', 'app/index.html', 'para-quem/index.html', 'historia/index.html', 'por-que-existe/index.html', 'politica-de-privacidade.html', 'termos-de-uso.html', 'aviso-legal.html', 'politica-de-cookies.html', 'excluir-conta.html']);
  const referrer = '<meta name="referrer" content="origin">';
  let n = 0;
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html') continue;
    let html = fs.readFileSync(file, 'utf8');
    const relative = path.relative(outDir, file).split(path.sep).join('/');
    if (SENSITIVE.has(relative) && !/name=["']referrer["']/.test(html)) {
      if (/<meta charset=[^>]*>/i.test(html)) html = html.replace(/<meta charset=[^>]*>/i, (m) => m + referrer);
      else if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + referrer);
      else { errors.push('referrer: sem ponto de inserção em ' + relative); continue; }
      fs.writeFileSync(file, html);
    }
    // Destinos comerciais centralizados: em toda página com botão comercial (cabeçalho do menu ou data-commercial-intent).
    if (!/commercial-links\.js/.test(html) && /data-commercial-intent|rr-nav__cta/.test(html) && /<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, () => commercial + '</body>');
      fs.writeFileSync(file, html);
    }
    if (/data-rr-no-analytics/.test(html) || /src\/scripts\/analytics\.js/.test(html)) continue;
    const add = (/meta-pixel-consent\.js/.test(html) ? '' : consent) + analytics;
    if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, () => add + '</body>');
    else if (/<\/html>/i.test(html)) html = html.replace(/<\/html>/i, () => add + '</html>');
    else { errors.push('analytics: sem ponto de inserção em ' + file); continue; }
    fs.writeFileSync(file, html);
    n++;
  }
  return n;
}

// Equilíbrio tipográfico: link do CSS compartilhado em todas as páginas HTML do /lancamento.
function applyTypography({ outDir, listFiles, errors }) {
  const tag = '<link rel="stylesheet" href="/src/styles/typography-balance.css">';
  let n = 0;
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html') continue;
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('typography-balance.css')) continue;
    let out;
    if (/<\/head>/i.test(html)) out = html.replace(/<\/head>/i, () => tag + '</head>');
    else if (/<meta charset=[^>]*>/i.test(html)) out = html.replace(/<meta charset=[^>]*>/i, (m) => m + tag); // páginas sem <head> explícito
    else { errors.push('typography: sem ponto de inserção em ' + file); continue; }
    fs.writeFileSync(file, out);
    n++;
  }
  return n;
}
module.exports = { applyFooterStyle, applySiteFooter, applyLegalShell, applyTypography, applySiteHeader, cleanPartials, applyAnalytics, PAGES };
