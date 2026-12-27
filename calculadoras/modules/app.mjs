import { calculate, parseMeasure } from './rules.mjs';
import { organizeWater, detailsCopy } from './presentation.mjs';
import { copy, languages } from './locales.mjs';
import { content, metadata, kinds } from './template.mjs';
const kind = document.body.dataset.kind;
// Idioma: ?lang=xx na URL tem prioridade; senão vale o idioma do seletor oficial do cabeçalho (mesmo armazenamento do site).
const official = window.rerouteI18n;
const urlLang = new URL(location.href).searchParams.get('lang');
const officialLang = String(official?.getLanguage?.() || 'pt');
let lang = Object.hasOwn(copy, urlLang) ? urlLang : Object.hasOwn(copy, officialLang) ? officialLang : 'pt';
if (official && official.getLanguage() !== lang) official.applyLanguage(lang);
const root = document.getElementById('surface');
function mount() {
  root.innerHTML = content(kind, lang);
  document.documentElement.lang = languages[lang];
  const meta = metadata(kind, lang);
  document.title = meta.title;
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) document.querySelector(selector).content = meta.description;
  document.querySelector('meta[property="og:title"]').content = meta.title;
  root.querySelector('[data-cookie-preferences]')?.addEventListener('click', () => {
    const texts = {
      pt: ['Preferências de cookies', 'Nestas calculadoras, cookies e rastreadores opcionais permanecem desativados. Seus números ficam somente nesta página e não são armazenados nem enviados. Não há preferências opcionais para ativar aqui.', 'Fechar'],
      en: ['Cookie preferences', 'On these calculators, optional cookies and trackers remain disabled. Your numbers stay on this page and are neither stored nor sent. There are no optional preferences to enable here.', 'Close'],
      es: ['Preferencias de cookies', 'En estas calculadoras, las cookies y los rastreadores opcionales permanecen desactivados. Tus números permanecen en esta página y no se guardan ni se envían. No hay preferencias opcionales que activar aquí.', 'Cerrar']
    }[lang];
    const dialog = document.createElement('dialog'); dialog.className = 'footer-dialog';
    const title = document.createElement('h2'); title.id = 'footer-cookie-title'; title.textContent = texts[0];
    const description = document.createElement('p'); description.textContent = texts[1];
    const close = document.createElement('button'); close.type = 'button'; close.textContent = texts[2];
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { dialog.remove(); root.querySelector('[data-cookie-preferences]')?.focus(); });
    dialog.setAttribute('aria-labelledby', title.id); dialog.append(title, description, close); document.body.append(dialog); dialog.showModal();
  });
  const form = document.getElementById('calculator');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault(); update(true);
    if (document.getElementById('result-number').textContent !== '—') {
      const result = document.getElementById('calculation-result');
      result.focus({ preventScroll: true });
      if (innerWidth <= 650) result.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  });
  form.addEventListener('input', () => update(false));
  document.getElementById('clear-calculation').addEventListener('click', () => { clear(); document.getElementById('weight').focus(); });
}
function clear() {
  const form = document.getElementById('calculator');
  if (form) HTMLFormElement.prototype.reset.call(form);
  if (document.getElementById('error')) document.getElementById('error').textContent = '';
  for (const id of ['weight', 'height']) document.getElementById(id)?.removeAttribute('aria-invalid');
  pending();
}
function pending() {
  if (!document.getElementById('result-number')) return;
  const c = copy[lang];
  document.getElementById('result-label').textContent = c.pending;
  document.getElementById('result-number').textContent = '—';
  document.getElementById('result-explanation').textContent = c.pendingText;
  document.getElementById('result-extra').textContent = '';
  document.getElementById('result-details').replaceChildren();
}
function resultDetails(result, weightText) {
  const c = copy[lang], d = detailsCopy[lang], box = document.getElementById('result-details');
  const number = (n, decimals = 0) => new Intl.NumberFormat(languages[lang], { maximumFractionDigits: decimals }).format(n);
  const add = (tag, text, className = '') => {
    const node = document.createElement(tag); node.textContent = text;
    if (className) node.className = className;
    box.append(node); return node;
  };
  if (kind === 'proteina') {
    const weight = parseMeasure(weightText, 'weight');
    const dl = add('dl', '', 'weight-details');
    for (const [label, value] of [[d.informed, `${number(weight, 1)} kg`], [d.reference, `${Math.abs(result.reference - Math.round(result.reference * 100) / 100) > 1e-9 ? '≈ ' : ''}${number(result.reference, 2)} kg`]]) {
      const term = document.createElement('dt'), data = document.createElement('dd');
      term.textContent = label; data.textContent = value; dl.append(term, data);
    }
    add('p', Math.abs(weight - result.reference) > 1e-9 ? d.weightChanged : d.weightSame, 'result-note');
    add('p', d.weightPrecision, 'muted');
    add('strong', d.notPrescription, 'non-prescription');
  } else if (kind === 'agua') {
    const plan = organizeWater(result.value);
    add('h3', d.organization);
    add('p', `${d.cups}: ${number(plan.fullCups)} ${d.cupWord}${plan.remainderMl ? ` ${d.plus} ${number(plan.remainderMl)} mL` : ''}.`, 'result-note');
    const list = add('ul', '', 'water-periods');
    plan.periodsMl.forEach((value, index) => {
      const item = document.createElement('li'), label = document.createElement('span'), amount = document.createElement('strong');
      label.textContent = d.periods[index]; amount.textContent = `${number(value)} mL`; item.append(label, amount); list.append(item);
    });
    add('p', `${d.total}: ${number(result.value)} mL`, 'water-total');
    add('p', d.waterNote, 'result-note');
  } else {
    add('p', d.classification, 'muted');
    const bar = add('div', '', 'bmi-scale'); bar.setAttribute('aria-hidden', 'true');
    c.categories.forEach((_, index) => { const segment = document.createElement('span'); segment.className = index === result.category ? 'is-current' : ''; bar.append(segment); });
  }
}
function update(explicit) {
  const c = copy[lang], i = kinds.indexOf(kind);
  const weight = document.getElementById('weight'), height = document.getElementById('height');
  const error = document.getElementById('error');
  pending(); error.textContent = '';
  weight.removeAttribute('aria-invalid'); height.removeAttribute('aria-invalid');
  if (!weight.value.trim() || !height.value.trim()) {
    if (explicit) error.textContent = c.numberError;
    return;
  }
  try {
    const result = calculate(kind, weight.value, height.value);
    if (!document.getElementById('eligible').checked) {
      if (explicit) error.textContent = c.eligibilityError;
      return;
    }
    document.getElementById('result-label').textContent = c.result;
    document.getElementById('result-number').textContent = `${new Intl.NumberFormat(languages[lang], { maximumFractionDigits: kind === 'imc' ? 1 : 0, minimumFractionDigits: kind === 'imc' ? 1 : 0 }).format(result.value)} ${c.units[i]}`;
    document.getElementById('result-explanation').textContent = c.resultText[i];
    document.getElementById('result-extra').textContent = kind === 'imc' ? c.categories[result.category] : result.capped ? c.cap : '';
    resultDetails(result, weight.value);
  } catch (err) {
    error.textContent = err.message === 'range' ? c.rangeError : c.numberError;
    weight.setAttribute('aria-invalid', 'true'); height.setAttribute('aria-invalid', 'true');
  }
}
// Seletor oficial de idioma (cabeçalho compartilhado): reage à troca sem recarregar a página.
window.addEventListener('reroute:languagechange', (event) => {
  const next = event.detail?.language;
  if (!Object.hasOwn(copy, next) || next === lang) return;
  clear();
  lang = next;
  // Only language is written to URL. Measurements and results never are.
  history.replaceState(null, '', `${location.pathname}${lang === 'pt' ? '' : `?lang=${lang}`}`);
  mount();
});
mount();
// Do not retain inputs in the back-forward cache or browser form restoration.
window.addEventListener('pagehide', clear);
window.addEventListener('pageshow', clear);
