/*
 * Componente único do bloco "Chega de procrastinar." (título + subtítulo + botão COMECE JÁ →) de /lancamento/.
 * Texto e comportamento ficam SÓ aqui. O build (scripts/build-lancamento.js) aplica o componente nas páginas
 * listadas em PLACEMENTS — nada mais é alterado (cabeçalho, planos, linha das 72 horas, Home etc. ficam como estão).
 *
 * Comportamento: o botão leva a /lancamento#cadastro-topo (âncora que já existe). Ao chegar por esse CTA, o script
 * clica no banner do formulário (signup-banner-focus.js) — o mesmo mecanismo do banner do topo — e seleciona o campo
 * "Seu nome". Abertura normal de /lancamento não rola nem foca.
 */
const fs = require('node:fs');
const path = require('node:path');

const BASE = '/lancamento';
const FORM_ANCHOR = 'cadastro-topo';
const TARGET = `${BASE}/app#planos`; // pré-lançamento: apresentação do produto; no lançamento commercial-links.js leva à loja

const BUTTON = { pt: 'BAIXE E EXPERIMENTE GRÁTIS', en: 'DOWNLOAD AND TRY FREE', es: 'DESCARGA Y PRUEBA GRATIS' }; // pré-lançamento (padrão)
const BUTTON_LAUNCH = BUTTON; // só com html[data-commercial-mode=launch]
const BAND = { title: 'Chega de procrastinar.', text: 'Seu processo de emagrecimento começa com uma decisão.' }; // EN/ES: dicionário do site

// Onde cada página recebe o bloco (arquivo em dist/lancamento -> posição).
const PLACEMENTS = {
  'para-quem/index.html': 'before-footer',        // depois do card da página, antes do rodapé
  'por-que-existe/index.html': 'replace-pain-cta', // "Mais informações": o botão COMECE JÁ solto vira o bloco completo
  'historia/index.html': 'before-footer',          // logo abaixo do card (vídeo + fotos), antes do rodapé
  'ebook/index.html': 'before-footer',             // depois de "Perguntas frequentes", antes do rodapé
  'app/index.html': 'existing'                     // já tem o bloco: fica como está (só ganha o destino e o foco)
};
// Páginas que só carregam o script de chegada (a Home recebe o foco, mas não ganha bloco).
const SCRIPT_ONLY = ['index.html'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function bandHtml(slug) {
  return `<div class="rr-cta-band rr-final-cta" id="comece-ja" data-rr-cta-final><div class="rr-cta-band__inner">` +
    `<h2 class="rr-cta-band__title">${BAND.title}</h2><p class="rr-cta-band__text">${BAND.text}</p>` +
    `<a class="rr-cta-main" href="${TARGET}" data-analytics-name="cta_final_${slug}" data-commercial-intent="download" data-commercial-position="band_final"><span data-i18n-skip data-rr-label="main">${esc(BUTTON.pt)}</span> <span class="rr-arrow" aria-hidden="true">→</span></a>` +
    `</div></div>`;
}

function clientScript() {
  const data = JSON.stringify({ button: BUTTON, buttonLaunch: BUTTON_LAUNCH, anchor: FORM_ANCHOR });
  return `/* Gerado por scripts/lancamento-cta.js — não editar. */
(function () {
  var D = ${data};
  var FLAG = 'rr-cta-focus';
  function lang() {
    var l = '';
    try { l = localStorage.getItem('reroute-language') || ''; } catch (e) {}
    l = (l || document.documentElement.lang || 'pt').slice(0, 2).toLowerCase();
    return l === 'en' || l === 'es' ? l : 'pt';
  }
  function apply(l) {
    l = l || lang();
    var launch = document.documentElement.getAttribute('data-commercial-mode') === 'launch';
    var set = launch ? D.buttonLaunch : D.button;
    document.querySelectorAll('[data-rr-label="main"]').forEach(function (el) {
      if (set[l] && el.textContent !== set[l]) el.textContent = set[l];
    });
  }
  // Mecanismo já existente no banner da Home (signup-banner-focus.js): foca "Seu nome" com preventScroll,
  // rola só se o campo estiver fora da área útil e destaca o campo. Aqui só acrescentamos select().
  function focusName() {
    var banner = document.querySelector('#' + D.anchor + ' .signup-artwork-link');
    var n = document.getElementById('nome');
    if (banner) banner.click(); else if (n) n.focus({ preventScroll: true });
    if (n) { try { n.select(); } catch (e) {} }
  }
  function setFlag() { try { sessionStorage.setItem(FLAG, '1'); } catch (e) {} }
  function takeFlag() {
    try { var v = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); return v === '1'; } catch (e) { return true; }
  }
  var BAND_LINK = '.rr-cta-band a[href*="#' + D.anchor + '"]';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest(BAND_LINK);
    if (!a) return;
    setFlag();
    if (!document.getElementById(D.anchor)) return; // outra página: navegação normal, o foco acontece na chegada
    e.preventDefault(); // já em /lancamento: só rolagem + foco
    history.replaceState(null, '', location.pathname + location.search + '#' + D.anchor);
    focusName();
  }, true);
  function onArrival() {
    if (location.hash !== '#' + D.anchor || !document.getElementById(D.anchor)) return; // abertura normal: nada é rolado nem focado
    if (!takeFlag()) return; // chegou por outro caminho (ex.: link do cabeçalho): comportamento antigo
    setTimeout(focusName, 300);
    var fix = function () {
      var n = document.getElementById('nome'), r = n && n.getBoundingClientRect();
      if (r && (r.top < 0 || r.bottom > window.innerHeight)) focusName();
    };
    if (document.readyState === 'complete') setTimeout(fix, 400); else window.addEventListener('load', function () { setTimeout(fix, 200); });
  }
  apply();
  document.addEventListener('DOMContentLoaded', function () { apply(); onArrival(); });
  window.addEventListener('reroute:languagechange', function (e) { apply(e && e.detail && e.detail.language); });
})();
`;
}

const CSS = `/* Gerado por scripts/lancamento-cta.js — não editar. */
.rr-final-cta a.rr-cta-main{white-space:normal;text-align:center;line-height:1.2;padding-top:12px;padding-bottom:12px}
`;

function applyFinalCta({ outDir, listFiles, rel, errors }) {
  const report = [];
  const known = new Set([...Object.keys(PLACEMENTS), ...SCRIPT_ONLY]);
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html') continue;
    const r = rel(file);
    if (!known.has(r)) continue;
    let html = fs.readFileSync(file, 'utf8');
    const before = html;
    const slug = r.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/^index$/, 'home').replace(/-/g, '_');
    const mode = PLACEMENTS[r] || 'script-only';

    if (mode === 'before-footer') {
      if (!/<footer[\s>]/.test(html)) { errors.push(`cta-final: ${r} sem <footer>`); continue; }
      html = html.replace(/<footer[\s>]/, (m) => bandHtml(slug) + m);
    } else if (mode === 'replace-pain-cta') {
      const re = /<section class="section pain-cta-wrap">[\s\S]*?<\/section>/;
      if (!re.test(html)) { errors.push(`cta-final: ${r} sem a seção do botão solto`); continue; }
      html = html.replace(re, `<section class="section pain-cta-wrap">${bandHtml(slug)}</section>`);
    } else if (mode === 'existing') {
      // O bloco de /app já existe: só garante o destino único (o foco vem do script).
      const re = /(<div class="rr-cta-band"[^>]*>[\s\S]*?<a class="rr-cta-main" href=")[^"]*(")/;
      if (!re.test(html)) { errors.push(`cta-final: ${r} sem o bloco existente`); continue; }
      html = html.replace(re, `$1${TARGET}$2`);
    }

    if (mode !== 'existing' && mode !== 'script-only') {
      const cssLink = (f) => `<link rel="stylesheet" href="${BASE}/src/styles/${f}">`;
      const css = `${/cta-comercial\.css/.test(html) ? '' : cssLink('cta-comercial.css')}${cssLink('cta-final.css')}`;
      if (html.includes('</head>')) html = html.replace('</head>', css + '</head>');
      else { errors.push(`cta-final: ${r} sem </head>`); continue; }
    }
    const js = `<script src="${BASE}/src/scripts/cta-final.js" defer></script>`;
    if (!html.includes('</body>')) { errors.push(`cta-final: ${r} sem </body>`); continue; }
    html = html.replace('</body>', js + '</body>');

    if (html !== before) fs.writeFileSync(file, html);
    report.push({ page: r, placed: mode });
  }
  const missing = [...known].filter((k) => !report.some((x) => x.page === k));
  if (missing.length) errors.push(`cta-final: páginas não processadas: ${missing.join(', ')}`);
  fs.mkdirSync(path.join(outDir, 'src/scripts'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'src/styles'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'src/scripts/cta-final.js'), clientScript());
  fs.writeFileSync(path.join(outDir, 'src/styles/cta-final.css'), CSS);
  return report;
}

module.exports = { applyFinalCta };
