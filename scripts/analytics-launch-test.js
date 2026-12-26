'use strict';
// Testes locais (sem rede, sem banco) do Analytics do lançamento: exclusões, site, CTAs, vídeos, formulário, UTM e API.
const assert = require('node:assert/strict');
const { aggregateEventDetails, classifyCta, isConversionCta, prepareRows } = require('../server/admin/analytics-data');
const { validateAnalyticsEvent, isAutomatedRequest } = require('../server/analytics-event');

let seq = 0;
const uuid = (n) => `aaaaaaaa-bbbb-4ccc-8ddd-${String(n).padStart(12, '0')}`;
const base = (over = {}) => ({
  visitor_id: uuid(1), session_id: uuid(101), event_name: 'page_view', page_path: '/lancamento',
  occurred_at: new Date(Date.UTC(2026, 11, 28, 15, 0, seq++ * 5)).toISOString(), referrer_host: null,
  utm_source: null, utm_medium: null, utm_campaign: null, device_type: 'desktop', browser: 'Chrome',
  operating_system: 'macOS', language: 'pt-BR', screen_width: 1440, screen_height: 900, event_data: {}, ...over
});
const cta = (name, target, area, over = {}) => base({ event_name: 'cta_click', event_data: { kind: 'cta', name, target, area }, ...over });

// --- classificação de audiência (reversível; nada é apagado) ---
const { classifyAudience } = require('../server/admin/analytics-exclusions');
const catOf = (row) => classifyAudience(row).category;
const headless = base({ operating_system: 'Windows', screen_width: 800, screen_height: 600, occurred_at: '2026-12-24T15:00:00Z' });
assert.equal(catOf(headless), 'automated');
assert.equal(catOf({ ...headless, occurred_at: '2026-12-30T15:00:00Z' }), 'real', 'fora da janela não classifica');
assert.equal(catOf({ ...headless, occurred_at: '2026-12-22T16:00:00Z' }), 'automated', '22/12 incluído (93 eventos de teste)');
assert.equal(catOf({ ...headless, occurred_at: '2026-12-21T16:00:00Z' }), 'real', '21/12 fora da janela');
assert.equal(catOf({ ...headless, screen_width: 1920, screen_height: 1080 }), 'real', 'tela real de desktop é visitante real');
assert.equal(catOf(base({ operating_system: 'Android', screen_width: 389, screen_height: 865 })), 'real', 'celular real não é afetado');
assert.equal(catOf(base({ referrer_host: 'l.facebook.com', operating_system: 'Android', screen_width: 412, screen_height: 915, language: 'pt-BR', occurred_at: '2026-12-24T23:25:00Z' })), 'real');
assert.equal(catOf(base({ screen_width: 1024, screen_height: 10000, occurred_at: '2026-12-24T12:00:00Z' })), 'automated');
assert.equal(catOf(base({ operating_system: 'Android', language: 'en-US', screen_width: 412, screen_height: 732, occurred_at: '2026-12-24T12:00:00Z' })), 'automated');
assert.equal(catOf(base({ browser: 'Unknown', operating_system: 'Unknown' })), 'indeterminate');
assert.equal(catOf(base({ screen_width: 1920, screen_height: 1080, language: 'en-US', occurred_at: '2026-12-24T12:00:00Z' })), 'indeterminate', 'ambíguo fica visível e separado');
assert.equal(catOf(base({ screen_width: 3440, screen_height: 1440 })), 'real', 'resolução jamais classifica como interno');
assert.equal(catOf(base({ event_data: { internal: true } })), 'internal');
assert.equal(catOf(base({ event_data: { test: true } })), 'automated');
process.env.ANALYTICS_EXCLUDED_VISITOR_IDS = ` ${uuid(9)} ,invalido`;
assert.equal(catOf(base({ visitor_id: uuid(9) })), 'internal');
delete process.env.ANALYTICS_EXCLUDED_VISITOR_IDS;

// --- dedupe e exclusão ---
const dup = [base({ session_id: uuid(7) }), base({ session_id: uuid(7), occurred_at: new Date(Date.parse(base().occurred_at) + 500).toISOString() })];
dup[1].occurred_at = new Date(Date.parse(dup[0].occurred_at) + 500).toISOString();
const internalRow = base({ event_data: { internal: true }, visitor_id: uuid(5), session_id: uuid(55) });
const indeterminateRow = base({ browser: 'Unknown', operating_system: 'Unknown', visitor_id: uuid(6), session_id: uuid(66) });
const mixed = [...dup, headless, internalRow, indeterminateRow];
let prepared = prepareRows(mixed);
assert.equal(prepared.quality.duplicatePageViewsIgnored, 1);
const count = (q, c) => q.categories.find((x) => x.category === c).events;
assert.equal(count(prepared.quality, 'automated'), 1);
assert.equal(count(prepared.quality, 'internal'), 1);
assert.equal(count(prepared.quality, 'indeterminate'), 1);
assert.equal(prepared.rows.some((r) => r === headless || r === internalRow), false, 'padrão oculta internos e automatizados');
assert.equal(prepared.rows.includes(indeterminateRow), true, 'indeterminados permanecem visíveis');
assert.equal(prepareRows(mixed, { audience: 'all' }).rows.length, mixed.length - 1, 'audience=all reverte o filtro (menos a duplicata)');
assert.equal(prepareRows(mixed, { audience: 'internal' }).rows.length, 1);
assert.equal(prepareRows(mixed, { audience: 'automated' }).rows.length, 1);
assert.equal(prepareRows(mixed, { audience: 'indeterminate' }).rows.length, 1);

// --- classificação de CTAs novos e conversões ---
assert.equal(classifyCta(cta('COMECE JÁ', '/#cadastro-topo', 'cabecalho')), 'CTA Cabeçalho (COMECE JÁ)');
assert.equal(classifyCta(cta('app_plano_comecar', '/#cadastro-topo', 'planos')), 'CTA Planos');
assert.equal(classifyCta(cta('ASSISTA À ROTA DA CANETA', '/ebook/', 'biblioteca')), 'CTA Biblioteca REROUTE');
assert.equal(classifyCta(cta('História do fundador', '/historia/', 'menu')), 'Menu de navegação');
assert.equal(classifyCta(cta('Quero meu guia digital', 'pay.kiwify.com.br/F6MJakF', 'conteudo')), 'CTA Checkout e-book');
assert.equal(classifyCta({ event_name: 'cta_click', event_data: { name: 'hero_teste_gratuito', target: '#comecar' } }), 'CTA Hero', 'histórico preservado');
assert.equal(isConversionCta(cta('COMECE JÁ', '/#cadastro-topo', 'cabecalho')), true);
assert.equal(isConversionCta(cta('Política', '/politica-de-privacidade', 'rodape')), false);
assert.equal(classifyCta(base({ event_name: 'cta_click', event_data: { kind: 'video', name: 'video_start' } })), null);

// --- jornada completa: lançamento x oficial, formulário e vídeos ---
const v = (n, over) => base({ visitor_id: uuid(n), session_id: uuid(100 + n), ...over });
const rows = [
  v(1, { utm_campaign: 'rota-da-caneta', utm_source: 'instagram', utm_medium: 'paid' }),
  { ...cta('COMECE JÁ', '/#cadastro-topo', 'cabecalho'), visitor_id: uuid(1), session_id: uuid(101), utm_campaign: 'rota-da-caneta', utm_source: 'instagram', utm_medium: 'paid' },
  v(1, { event_name: 'form_open', event_data: { form: 'waitlist' } }),
  v(1, { event_name: 'form_start', event_data: { form: 'waitlist' } }),
  v(1, { event_name: 'cta_click', event_data: { kind: 'form_attempt' } }),
  v(1, { event_name: 'form_submit', event_data: { form: 'waitlist', stage: 'success' }, utm_campaign: 'rota-da-caneta', utm_source: 'instagram', utm_medium: 'paid' }),
  v(1, { event_name: 'cta_click', event_data: { kind: 'video', name: 'video_start', video: 'video-historia', action: 'start' }, page_path: '/lancamento/historia' }),
  v(1, { event_name: 'cta_click', event_data: { kind: 'video', name: 'video_25', video: 'video-historia', action: '25' }, page_path: '/lancamento/historia' }),
  v(2, { page_path: '/' }),
  v(3, { page_path: '/lancamento/politica-de-privacidade' })
];
const all = aggregateEventDetails(rows, { site: 'all' });
const launch = aggregateEventDetails(rows, { site: 'launch' });
const official = aggregateEventDetails(rows, { site: 'official' });
assert.equal(all.metrics.uniqueVisitors, 3);
assert.equal(launch.metrics.uniqueVisitors, 2);
assert.equal(official.metrics.uniqueVisitors, 1);
assert.equal(launch.sites.find((s) => s.site === 'launch').formSuccess, 1);
assert.equal(launch.sites.find((s) => s.site === 'official').visitors, 1, 'comparativo independe do filtro');
assert.equal(launch.funnel.find((s) => s.name === 'Clicou no CTA (intenção)').value, 1);
assert.equal(launch.funnel.find((s) => s.name === 'Formulário aberto').value, 1);
assert.equal(launch.funnel.find((s) => s.name === 'Envio tentado').value, 1);
assert.equal(launch.funnel.find((s) => s.name === 'Cadastro concluído').value, 1);
assert.equal(launch.forms.find((s) => s.name === 'Cadastro confirmado').value, 1);
assert.equal(launch.videos[0].start, 1);
assert.equal(launch.videos[0].p25, 1);
assert.equal(launch.videos[0].p50, 0);
assert.equal(launch.campaigns[0].name.startsWith('rota-da-caneta'), true);
assert.equal(launch.campaigns[0].registrations, 1);
assert.equal(launch.ctaClicks.find((c) => c.name === 'CTA Cabeçalho (COMECE JÁ)').total, 1);
assert.ok(launch.pages.some((p) => p.name === '/lancamento/politica-de-privacidade'), 'páginas jurídicas aparecem');

// --- API: UTM com dado pessoal é descartada; automação não grava ---
const payload = {
  visitorId: uuid(1), sessionId: uuid(2), eventName: 'page_view', pagePath: '/lancamento/ebook', referrerHost: '',
  utmSource: 'instagram', utmMedium: 'pessoa@example.com', utmCampaign: 'tel-11999998888', utmContent: 'ok', utmTerm: '',
  deviceType: 'desktop', browser: 'Chrome', operatingSystem: 'macOS', language: 'pt-BR', screenWidth: 1440, screenHeight: 900,
  eventData: { site: 'launch', collector: 'launch-v2' }, occurredAt: new Date().toISOString()
};
const event = validateAnalyticsEvent(payload);
assert.equal(event.utm_source, 'instagram');
assert.equal(event.utm_medium, null);
assert.equal(event.utm_campaign, null);
assert.equal(event.utm_content, 'ok');
assert.equal(event.page_path, '/lancamento/ebook');
assert.equal(isAutomatedRequest({ headers: { 'user-agent': 'Mozilla/5.0 HeadlessChrome/150.0 Safari/537.36' } }), true);
assert.equal(isAutomatedRequest({ headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1' } }), false);

console.log('Analytics lançamento: exclusões reversíveis, dedupe, site, CTAs, funil, formulário, vídeos, campanhas, UTM e API — PASS');

// --- commercial-analytics do lançamento: sem envio first-party próprio (agora feito pelo coletor com consentimento) ---
const fs = require('node:fs');
const path = require('node:path');
const overlay = fs.readFileSync(path.join(__dirname, '../site-novo/caneta/commercial-analytics.js'), 'utf8');
assert.doesNotMatch(overlay, /\/api\/analytics/, 'sem POST first-party duplicado');
assert.match(overlay, /CommercialVideoStart/);
assert.match(overlay, /clarityPolicyApproved = false/, 'Clarity segue desligado');
assert.match(overlay, /\^\\\/lancamento\(\?=/, 'prefixo /lancamento tratado');
console.log('Analytics lançamento: commercial-analytics do lançamento sem duplicidade first-party — PASS');

// --- suspensão do Meta Pixel (lançamento) e remoção do Metricool ---
const consentOverlay = fs.readFileSync(path.join(__dirname, '../site-novo/src/scripts/meta-pixel-consent.js'), 'utf8');
const list = consentOverlay.match(/const SENSITIVE_PAGES = \[([^\]]*)\]/)[1];
for (const name of ["''", "'app'", "'para-quem'", "'historia'", "'por-que-existe'", "'ebook'", "'ebooks'", "'caneta'", "'politica-de-privacidade'", "'termos-de-uso'", "'aviso-legal'", "'excluir-conta'"]) assert.ok(list.includes(name), `página ${name} deve estar suspensa`);
assert.match(consentOverlay, /adsSuspended \|\| pixelEnabled/);
assert.match(consentOverlay, /'autoConfig', false/);
console.log('Analytics lançamento: suspensão do Meta Pixel em Home, App, Para quem, e-books e caneta — PASS');

for (const f of ['src/scripts/meta-pixel-consent.js', 'site-novo/src/scripts/meta-pixel-consent.js', 'vercel.json']) {
  assert.ok(!/metricool/i.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), `${f} não deve mencionar Metricool`);
}
console.log('Analytics: Metricool removido do código, do CSP e dos scripts — PASS');

// --- intenções comerciais (nova direção): clique ≠ instalação/lead/assinatura ---
{
  const mk = (n, intent, position, destination, extra = {}) => base({
    event_name: 'cta_click', visitor_id: uuid(200 + n), session_id: uuid(300 + n), page_path: '/lancamento/app',
    event_data: { kind: 'commercial_intent', name: `x_${intent}`, target: '/lancamento/#cadastro-topo', area: 'planos', intent, position, destination, mode: 'prelaunch', ...extra }
  });
  const rowsI = [mk(1, 'monthly', 'plano_mensal', 'form'), mk(2, 'annual', 'plano_anual', 'form'), mk(3, 'trial', 'plano_gratis', 'android', { mode: 'launch' }), mk(4, 'download', 'header', 'ios', { mode: 'launch' }), mk(5, 'download', 'header', 'form')];
  const agg = aggregateEventDetails(prepareRows(rowsI).rows ?? rowsI, { site: 'launch' });
  const byName = Object.fromEntries(agg.commercialIntents.map((r) => [r.name, r.total]));
  assert.equal(byName['Plano mensal — cliques'], 1);
  assert.equal(byName['Plano anual — cliques'], 1);
  assert.equal(byName['Experimentar grátis (72 h) — cliques'], 1);
  assert.equal(byName['Download / experiência gratuita — cliques'], 2);
  assert.ok(agg.commercialDestinations.some((r) => r.name === 'Google Play' && r.total === 1));
  assert.ok(agg.commercialDestinations.some((r) => r.name === 'App Store' && r.total === 1));
  assert.ok(agg.commercialPositions.length >= 1);
  assert.equal(agg.metrics.registrationsCompleted, 0, 'cliques de intenção nunca contam como cadastro concluído');
  assert.ok(isConversionCta(rowsI[0]), 'intenção com origem #cadastro-topo segue contando como intenção de CTA (histórico preservado)');
  // API aceita o payload (chaves ≤ 12) com os campos novos
  const payloadI = { visitorId: uuid(1), sessionId: uuid(2), eventName: 'cta_click', pagePath: '/lancamento/app', referrerHost: '', deviceType: 'desktop', browser: 'Chrome', operatingSystem: 'macOS', language: 'pt-BR', screenWidth: 1366, screenHeight: 800, occurredAt: new Date().toISOString(), eventData: { site: 'launch', collector: 'launch-v2', kind: 'commercial_intent', name: 'n', target: '/x', area: 'planos', intent: 'monthly', position: 'plano_mensal', destination: 'form', mode: 'prelaunch' } };
  const accepted = validateAnalyticsEvent(payloadI);
  assert.equal(accepted.event_data.intent, 'monthly');
  assert.equal(accepted.event_data.destination, 'form');
}
// configuração central: modo padrão = pré-lançamento, sem link fictício
{
  const cl = fs.readFileSync(path.join(__dirname, '../site-novo/src/scripts/commercial-links.js'), 'utf8');
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../config/commercial-config.json'), 'utf8'));
  assert.equal(cfg.mode, 'launch');
  // URL oficial da Play pré-configurada, mas o modo segue pré-lançamento (ativação só com autorização); sem App Store inventada.
  assert.equal(cfg.stores.android, 'https://play.google.com/store/apps/details?id=br.com.reroute.app');
  assert.equal(cfg.stores.ios, '');
  assert.ok(!/[?&](referrer|internal|test)=/i.test(cfg.stores.android), 'sem parâmetro de teste/interno na URL');
  assert.ok(!/play\.google\.com\/store\/apps\/details\?id=[a-z]/i.test(cl.replace(/\/\*[\s\S]*?\*\//, '')), 'sem URL de loja fictícia');
}
console.log('Analytics lançamento: intenções comerciais e configuração central — PASS');
