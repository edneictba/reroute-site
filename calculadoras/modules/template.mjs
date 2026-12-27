import { footers } from './official-footer.mjs';
import { bands } from './official-cta.mjs';
import { copy, languages } from './locales.mjs';
import { detailsCopy } from './presentation.mjs';
export const kinds = ['proteina', 'agua', 'imc'];
export const canonical = (kind) => `https://www.reroute.com.br/calculadoras${kind === 'hub' ? '' : `/${kind}`}`;
const href = (kind, lang) => `/calculadoras${kind === 'hub' ? '' : `/${kind}`}${lang === 'pt' ? '' : `?lang=${lang}`}`;
const illustrations = ['proteina-oficial.webp', 'hidratacao-oficial.png', 'perfil-oficial.webp'];
const art = (index, className = '') => `<img class="official-art ${className}" src="/calculadoras/assets/${illustrations[index]}" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
function cards(lang, current = '') {
  const c = copy[lang];
  return `<div class="cards">${kinds.filter((k) => k !== current).map((k) => {
    const i = kinds.indexOf(k);
    return `<article class="tool-card"><div class="card-art">${art(i)}</div><h${current ? '3' : '2'}>${c.tools[i]}</h${current ? '3' : '2'}><p>${c.descriptions[i]}</p><div class="sample"><small>${c.example}</small><strong>${['84 g', lang === 'en' ? '2,100 mL' : '2.100 mL', lang === 'en' ? '24.2 kg/m²' : '24,2 kg/m²'][i]}</strong><span>70 kg · 170 cm</span></div><a class="button secondary" href="${href(k, lang)}">${c.open}<span class="sr-only">: ${c.tools[i]}</span></a></article>`;
  }).join('')}</div>`;
}
export function content(kind, lang = 'pt') {
  const c = copy[lang];
  const i = kinds.indexOf(kind);
  const hub = kind === 'hub';
  const title = hub ? c.title : c.titles[i];
  const intro = hub ? c.intro : detailsCopy[lang].shortIntro[i];
  return `<a class="skip" href="#main">${c.skip}</a>
<main id="main">
${hub ? '' : `<nav class="back-nav" aria-label="${c.hub}"><a class="back-link" href="${href('hub', lang)}">${c.back}</a></nav>`}
<section class="intro"><h1>${title}</h1><p class="lead">${intro}</p></section>
${hub ? cards(lang) : `<section class="calculator" aria-label="${c.titles[i]}">
<form id="calculator" autocomplete="off" novalidate><div class="fields"><label for="weight">${c.weight} <span>kg</span><input id="weight" type="text" inputmode="decimal" autocomplete="off" maxlength="12" aria-describedby="weight-help" placeholder="70"><small id="weight-help">${c.weightHint}</small></label><label for="height">${c.height} <span>cm</span><input id="height" type="text" inputmode="decimal" autocomplete="off" maxlength="12" aria-describedby="height-help" placeholder="170"><small id="height-help">${c.heightHint}</small></label></div><label class="eligibility"><input id="eligible" type="checkbox"><span>${i === 2 ? c.eligibilityBmi : c.eligibility}</span></label><p class="error" id="error" role="alert"></p><div class="actions"><button class="button" type="submit">${c.calculate}</button><button class="text-button" id="clear-calculation" type="button">${c.reset}</button></div><noscript><p>${c.nojs}</p></noscript></form>
<section class="result result-${kind}" id="calculation-result" tabindex="-1" aria-labelledby="result-label" aria-live="polite" aria-atomic="true"><div class="result-heading"><p id="result-label">${c.pending}</p>${art(i)}</div><div id="result-number" class="result-number">—</div><p id="result-explanation">${c.pendingText}</p><p id="result-extra"></p><div id="result-details"></div><p class="result-notice">${c.resultNotice}</p><details class="about-calculation"><summary>${c.aboutCalculation}</summary><div class="calculation-explanation"><h3>${c.formula}</h3><p class="formula">${c.formulas[i]}</p>${i === 2 ? '' : `<p>${c.reference}</p>`}<p><strong>${c.example}:</strong> ${c.examples[i]}</p><p class="muted">${c.limitNote}</p>${i !== 2 ? '' : `<div class="table-wrap"><table><caption>${c.table}</caption><tbody>${c.categories.map((name, idx) => `<tr><th scope="row">${name}</th><td>${c.ranges[idx]} kg/m²</td></tr>`).join('')}</tbody></table></div>`}</div></details></section></section>
<section class="reading"><h2>${c.faq}</h2>${c.questions[i].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section><section class="related"><h2>${c.other}</h2>${cards(lang, kind)}</section>`}
</main>${bands[lang]}${footers[lang]}`;
}
export function metadata(kind, lang = 'pt') {
  const i = kinds.indexOf(kind), c = copy[lang];
  return { title: `${kind === 'hub' ? c.hub : c.titles[i]} | REROUTE`, description: kind === 'hub' ? c.intro : c.intros[i], locale: languages[lang] };
}
export function breadcrumbs(kind) {
  const items = [{ '@type': 'ListItem', position: 1, name: copy.pt.home, item: 'https://www.reroute.com.br/' }, { '@type': 'ListItem', position: 2, name: copy.pt.hub, item: canonical('hub') }];
  if (kind !== 'hub') items.push({ '@type': 'ListItem', position: 3, name: copy.pt.tools[kinds.indexOf(kind)], item: canonical(kind) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}
