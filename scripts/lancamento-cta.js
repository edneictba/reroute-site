/*
 * Componente único do CTA final de /lancamento/ (bloco de fechamento + botões COMECE JÁ que levam ao registro de interesse).
 * Textos, destino e flag ficam SÓ aqui. É aplicado pelo build (scripts/build-lancamento.js) em todas as
 * páginas de dist/lancamento/, sem copiar HTML à mão nem duplicar o formulário.
 *
 * Quando o app for publicado no Google Play: trocar APP_PUBLISHED para true e rodar o build.
 */
const fs = require('node:fs');
const path = require('node:path');

const APP_PUBLISHED = false;
const BASE = '/lancamento';
const FORM_ANCHOR = 'cadastro-topo'; // âncora que JÁ existe na Home (seção do formulário)

// Decisão do fundador (23/12/2026): TODOS os botões de CTA dizem "COMECE JÁ" (cabeçalho, herói, bloco final e planos).
// O destino segue o registro de interesse (#cadastro-topo). Para mudar o texto, edite só aqui.
const COMECE_JA = { pt: 'COMECE JÁ', en: 'GET STARTED', es: 'COMIENZA YA' };
const COMECE_JA_SETA = { pt: 'COMECE JÁ →', en: 'GET STARTED →', es: 'COMIENZA YA →' };
const LABELS = {
  interest: { nav: COMECE_JA, main: COMECE_JA, plan: COMECE_JA_SETA },
  launched: { nav: COMECE_JA, main: COMECE_JA, plan: COMECE_JA_SETA }
};
const TRIAL = {
  pt: '72 horas de experiência inicial · E-book para assinantes',
  en: '72 hours of initial experience · E-book for subscribers',
  es: '72 horas de experiencia inicial · E-book para suscriptores'
};
const BAND = { title: 'Chega de procrastinar.', text: 'Seu processo de emagrecimento começa com uma decisão.' }; // traduzidos pelo dicionário do site

const labels = () => (APP_PUBLISHED ? LABELS.launched : LABELS.interest);

// Origem por arquivo (parâmetro ?origem= — só na URL; o formulário e o backend não mudam).
const ORIGINS = {
  'index.html': 'home',
  'app/index.html': 'app',
  'ebook/index.html': 'ebook',
  'ebooks/index.html': 'ebooks',
  'caneta/index.html': 'caneta',
  'historia/index.html': 'historia',
  'para-quem/index.html': 'para-quem',
  'por-que-existe/index.html': 'por-que-existe',
  'politica-de-privacidade.html': 'politica-de-privacidade',
  'termos-de-uso.html': 'termos-de-uso',
  'aviso-legal.html': 'aviso-legal',
  'excluir-conta.html': 'excluir-conta'
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const span = (kind, pt) => `<span data-i18n-skip data-rr-label="${kind}">${esc(pt)}</span>`;

function targetFor(origin) {
  return origin === 'home' ? `#${FORM_ANCHOR}` : `${BASE}?origem=${origin}#${FORM_ANCHOR}`;
}

function bandHtml(origin, L) {
  return `<div class="rr-cta-band rr-final-cta" id="comece-ja" data-rr-cta-final><div class="rr-cta-band__inner">` +
    `<h2 class="rr-cta-band__title">${BAND.title}</h2><p class="rr-cta-band__text">${BAND.text}</p>` +
    `<a class="rr-cta-main" href="${targetFor(origin)}" data-analytics-name="cta_final_${origin.replace(/-/g, '_')}">${span('main', L.main.pt)} <span class="rr-arrow" aria-hidden="true">→</span></a>` +
    `</div></div>`;
}

function clientScript() {
  const data = JSON.stringify({ labels: labels(), trial: TRIAL, anchor: FORM_ANCHOR });
  return `/* Gerado por scripts/lancamento-cta.js — não editar. */
(function () {
  var D = ${data};
  var STORAGE_KEY = 'reroute-language';
  function lang() {
    var l = '';
    try { l = localStorage.getItem(STORAGE_KEY) || ''; } catch (e) {}
    l = (l || document.documentElement.lang || 'pt').slice(0, 2).toLowerCase();
    return l === 'en' || l === 'es' ? l : 'pt';
  }
  function apply(l) {
    l = l || lang();
    document.querySelectorAll('[data-rr-label]').forEach(function (el) {
      var k = el.getAttribute('data-rr-label');
      var t = k === 'trial' ? D.trial[l] : D.labels[k] && D.labels[k][l];
      if (t && el.textContent !== t) el.textContent = t;
    });
  }
  // Reaproveita o mecanismo que já existe no banner da Home (signup-banner-focus.js):
  // clicar no banner foca o campo "Seu nome" (preventScroll), rola só se preciso e destaca o campo.
  function focusName() {
    var banner = document.querySelector('#' + D.anchor + ' .signup-artwork-link');
    if (banner) { banner.click(); return; }
    var n = document.getElementById('nome');
    if (n) n.focus({ preventScroll: true });
  }
  function arrivedByCta() {
    return location.hash === '#' + D.anchor || new URLSearchParams(location.search).has('origem');
  }
  function onArrival() {
    if (!arrivedByCta() || !document.getElementById(D.anchor)) return; // abertura normal: nada é rolado nem focado
    // Foca já no DOMContentLoaded (não espera vídeos/imagens) e corrige uma vez no load se o layout deslocou o campo.
    setTimeout(focusName, 300);
    var fix = function () {
      var n = document.getElementById('nome'), r = n && n.getBoundingClientRect();
      if (r && (r.top < 0 || r.bottom > window.innerHeight)) focusName();
    };
    if (document.readyState === 'complete') setTimeout(fix, 400); else window.addEventListener('load', function () { setTimeout(fix, 200); });
  }
  // Já está na Home: só rolagem + foco (sem recarregar a página).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#' + D.anchor + '"]');
    if (!a || !document.getElementById(D.anchor)) return;
    e.preventDefault();
    history.replaceState(null, '', location.pathname + location.search + '#' + D.anchor);
    focusName();
  }, true);
  apply();
  document.addEventListener('DOMContentLoaded', function () { apply(); onArrival(); });
  window.addEventListener('reroute:languagechange', function (e) { apply(e && e.detail && e.detail.language); });
})();
`;
}

const CSS = `/* Gerado por scripts/lancamento-cta.js — não editar. */
.rr-final-cta a.rr-cta-main{white-space:normal;text-align:center;line-height:1.2;padding-top:12px;padding-bottom:12px}
`;

/**
 * Aplica o componente em todas as páginas de outDir. Devolve um relatório.
 * listFiles(dir) -> caminhos absolutos; rel(file) -> caminho relativo a outDir (com /).
 */
function applyFinalCta({ outDir, listFiles, rel, errors }) {
  const L = labels();
  const report = [];
  for (const file of listFiles(outDir)) {
    if (path.extname(file).toLowerCase() !== '.html') continue;
    const r = rel(file);
    const origin = ORIGINS[r];
    if (!origin) { errors.push(`cta-final: página sem origem definida: ${r}`); continue; }
    let html = fs.readFileSync(file, 'utf8');
    const before = html;

    // 1) Remove o bloco final antigo (só existia em /app) para não duplicar.
    html = html.replace(/<div class="rr-cta-band"[^>]*>\s*<div class="rr-cta-band__inner">[\s\S]*?<\/a>\s*<\/div>\s*<\/div>/g, '');

    // 2) Botões existentes: destino + rótulo coerentes com o estado atual.
    let nav = 0, plan = 0, main = 0;
    html = html.replace(/<a ([^>]*?)href="(?:\/lancamento\/)?#cadastro-topo"([^>]*)>([\s\S]*?)<\/a>/g, (m, a, b, inner) => {
      const attrs = `${a}href="${targetFor(origin)}"${b}`;
      const arrow = /<span class="rr-arrow"[^>]*>[^<]*<\/span>/.exec(inner);
      const text = inner.replace(/<span class="rr-arrow"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (/rr-nav__cta/.test(a + b) && /^COMECE J[ÁA]$/i.test(text)) { nav++; return `<a ${attrs}>${span('nav', L.nav.pt)}</a>`; }
      if (/plan-card__btn/.test(a + b) && /^Começar agora/.test(text)) { plan++; return `<a ${attrs}>${span('plan', L.plan.pt)}</a>`; }
      if (/rr-cta-main/.test(a + b) && /^COMECE J[ÁA]$/i.test(text)) { main++; return `<a ${attrs}>${span('main', L.main.pt)} ${arrow ? arrow[0] : ''}</a>`; }
      return `<a ${attrs}>${inner}</a>`; // outros links para o cadastro: só o destino
    });

    // 3) Linha do plano: e-book só para assinantes.
    let trial = 0;
    html = html.replace(/<p>72 horas de experiência inicial · E-book incluso<\/p>/g, () => { trial++; return `<p>${span('trial', TRIAL.pt)}</p>`; });

    // 4) Bloco final antes do rodapé (ou depois do </main> quando a página não tem rodapé).
    const band = bandHtml(origin, L);
    if (/<footer[\s>]/.test(html)) html = html.replace(/<footer[\s>]/, (m) => band + m);
    else if (/<\/main>/.test(html)) html = html.replace('</main>', `</main>${band}`);
    else { errors.push(`cta-final: sem footer nem </main> em ${r}`); continue; }

    // 5) CSS/JS do componente em todas as páginas.
    const cssLink = (rel0) => `<link rel="stylesheet" href="${BASE}/src/styles/${rel0}">`;
    const needBandCss = !/cta-comercial\.css/.test(html);
    const cssBlock = `${needBandCss ? cssLink('cta-comercial.css') : ''}${cssLink('cta-final.css')}`;
    if (html.includes('</head>')) html = html.replace('</head>', cssBlock + '</head>');
    else { // página sem <head> explícito (ex.: /ebooks): depois do último stylesheet
      const links = [...html.matchAll(/<link rel="stylesheet"[^>]*>/g)];
      if (!links.length) { errors.push(`cta-final: sem lugar para o CSS em ${r}`); continue; }
      const last = links[links.length - 1];
      html = html.slice(0, last.index + last[0].length) + cssBlock + html.slice(last.index + last[0].length);
    }
    const js = `<script src="${BASE}/src/scripts/cta-final.js" defer></script>`;
    if (html.includes('</body>')) html = html.replace('</body>', js + '</body>');
    else if (html.includes('</html>')) html = html.replace('</html>', js + '</html>');
    else html += js;

    if (html !== before) fs.writeFileSync(file, html);
    report.push({ page: r, origin, nav, plan, main, trial });
  }
  fs.mkdirSync(path.join(outDir, 'src/scripts'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'src/styles'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'src/scripts/cta-final.js'), clientScript());
  fs.writeFileSync(path.join(outDir, 'src/styles/cta-final.css'), CSS);
  return report;
}

module.exports = { applyFinalCta, APP_PUBLISHED };
