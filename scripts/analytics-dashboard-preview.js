'use strict';
/*
 * Prévia LOCAL do dashboard de Analytics com DADOS 100% SINTÉTICOS (nenhum banco, nenhuma credencial, nenhum dado real).
 * Usa o mesmo código do dashboard real (server/admin/analytics-data.js, template e script do admin).
 * Uso: node scripts/analytics-dashboard-preview.js [porta]   (padrão 4187)  →  http://127.0.0.1:4187/
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const { renderAdminAnalytics } = require('../server/admin/analytics-template');
const { aggregateEventDetails, prepareRows } = require('../server/admin/analytics-data');
const { AUDIENCES } = require('../server/admin/analytics-exclusions');

let seed = 20261225;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function buildRows() {
  const rows = [];
  let visitorCounter = 1;
  const now = Date.now();
  const campaigns = [
    { utm_source: 'instagram', utm_medium: 'paid', utm_campaign: 'rota-da-caneta-remarketing' },
    { utm_source: 'facebook', utm_medium: 'paid', utm_campaign: 'rota-da-caneta-amplo' },
    { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio' },
    { utm_source: null, utm_medium: null, utm_campaign: null }
  ];
  const device = () => pick([
    { device_type: 'mobile', browser: 'Chrome', operating_system: 'Android', screen_width: 412, screen_height: 915 },
    { device_type: 'mobile', browser: 'Safari', operating_system: 'iOS', screen_width: 390, screen_height: 844 },
    { device_type: 'desktop', browser: 'Chrome', operating_system: 'Windows', screen_width: 1920, screen_height: 1080 }
  ]);
  const add = (v, extra) => rows.push({
    visitor_id: v.id, session_id: v.session, page_path: '/lancamento', referrer_host: null, utm_source: null, utm_medium: null,
    utm_campaign: null, language: 'pt-BR', duration_seconds: null, scroll_percent: null, event_data: {}, ...v.profile, ...extra,
    occurred_at: new Date(v.t + (extra.dt || 0) * 1000).toISOString()
  });
  const journey = (kind) => {
    const n = visitorCounter++;
    const launch = rnd() < 0.7;
    const v = { id: uuid(n), session: uuid(10000 + n), t: now - Math.floor(rnd() * 29 * 86400000) - 3600000, profile: { ...device(), ...pick(campaigns) } };
    if (kind === 'internal') v.profile = { ...v.profile, screen_width: 3440, screen_height: 1440, operating_system: 'Windows', browser: 'Chrome', device_type: 'desktop' };
    if (kind === 'automated') v.t = Date.parse('2026-12-24T12:00:00-03:00') + Math.floor(rnd() * 8 * 3600000);
    if (kind === 'automated') v.profile = { device_type: 'desktop', browser: 'Chrome', operating_system: 'Windows', screen_width: 800, screen_height: 600, utm_source: null, utm_medium: null, utm_campaign: null };
    if (kind === 'indeterminate') v.profile = { device_type: 'desktop', browser: 'Unknown', operating_system: 'Unknown', screen_width: 1489, screen_height: 1289, utm_source: null, utm_medium: null, utm_campaign: null };
    const flag = kind === 'internal' ? { internal: true } : {};
    const site = (kind === 'indeterminate') ? 'official' : (launch ? 'launch' : 'official');
    const base = site === 'launch' ? '/lancamento' : '';
    const data = (o = {}) => ({ site, collector: 'launch-v2', ...flag, ...o });
    const pages = kind === 'indeterminate' ? ['/ebook', '/caneta'] : [base || '/', `${base}/app`, `${base}/historia`, `${base}/ebook`];
    const first = pages[0];
    add(v, { event_name: 'page_view', page_path: first, dt: 0, event_data: data() });
    for (const [i, p] of pages.slice(1).entries()) if (rnd() < 0.55) add(v, { event_name: 'page_view', page_path: p, dt: 60 * (i + 1), event_data: data() });
    for (const m of [25, 50, 75, 90]) if (rnd() < 0.8 - m / 200) add(v, { event_name: 'scroll_depth', page_path: first, scroll_percent: m, dt: 10 + m, event_data: data() });
    add(v, { event_name: 'page_duration', page_path: first, duration_seconds: Math.floor(20 + rnd() * 140), dt: 200, event_data: data() });
    if (rnd() < 0.4) {
      add(v, { event_name: 'cta_click', page_path: first, dt: 30, event_data: data({ kind: 'cta', name: pick(['COMECE JÁ', 'hero_teste_gratuito', 'app_plano_comecar']), target: '/#cadastro-topo', area: pick(['cabecalho', 'hero', 'planos']) }) });
      if (rnd() < 0.5) { const it = pick(['download', 'download', 'trial', 'monthly', 'annual']); add(v, { event_name: 'cta_click', page_path: first, dt: 31, event_data: data({ kind: 'commercial_intent', name: 'sintetico_' + it, target: '/#cadastro-topo', area: pick(['cabecalho', 'planos']), intent: it, position: pick(['header', 'hero', 'plano_mensal', 'plano_anual', 'band_final']), destination: 'form', mode: 'prelaunch' }) }); }
      if (rnd() < 0.8) add(v, { event_name: 'form_open', page_path: first, dt: 35, event_data: data({ form: 'waitlist' }) });
      if (rnd() < 0.55) {
        add(v, { event_name: 'form_start', page_path: first, dt: 50, event_data: data({ form: 'waitlist' }) });
        if (rnd() < 0.7) {
          add(v, { event_name: 'cta_click', page_path: first, dt: 80, event_data: data({ kind: 'form_attempt', form: 'waitlist' }) });
          if (rnd() < 0.9) add(v, { event_name: 'form_submit', page_path: first, dt: 82, event_data: data({ form: 'waitlist', stage: 'success' }) });
          else add(v, { event_name: 'cta_click', page_path: first, dt: 82, event_data: data({ kind: 'form_error', form: 'waitlist' }) });
        } else add(v, { event_name: 'form_abandon', page_path: first, dt: 120, event_data: data({ form: 'waitlist' }) });
      }
    }
    if (rnd() < 0.3) add(v, { event_name: 'cta_click', page_path: pages[pages.length - 1], dt: 150, event_data: data({ kind: 'cta', name: 'Quero meu guia digital', target: 'pay.kiwify.com.br/F6MJakF', area: 'conteudo' }) });
    if (rnd() < 0.3) add(v, { event_name: 'cta_click', page_path: first, dt: 20, event_data: data({ kind: 'cta', name: 'ASSISTA À ROTA DA CANETA', target: `${base}/ebook/`, area: 'biblioteca' }) });
    if (rnd() < 0.5) {
      const video = pick(['video-historia', 'video-apresentacao-pagina-v4']);
      const reach = Math.floor(rnd() * 5);
      ['start', '25', '50', '75', 'complete'].slice(0, reach + 1).forEach((action, i) => add(v, { event_name: 'cta_click', page_path: `${base}/historia`, dt: 40 + i * 10, event_data: data({ kind: 'video', name: `video_${action}`, video, action, percent: action === 'start' ? 0 : action === 'complete' ? 100 : Number(action), area: 'conteudo' }) }));
    }
  };
  for (let i = 0; i < 260; i += 1) journey('real');
  for (let i = 0; i < 18; i += 1) journey('internal');
  for (let i = 0; i < 24; i += 1) journey('automated');
  for (let i = 0; i < 12; i += 1) journey('indeterminate');
  return rows;
}

const allRows = buildRows();
const types = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const port = Number(process.argv[2]) || 4187;
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/admin/analytics') {
    const audience = AUDIENCES.has(url.searchParams.get('audience')) ? url.searchParams.get('audience') : 'commercial';
    const site = ['launch', 'official'].includes(url.searchParams.get('site')) ? url.searchParams.get('site') : 'all';
    const days = Number(url.searchParams.get('days')) || 30;
    const since = Date.now() - days * 86400000;
    const { rows, quality } = prepareRows(allRows.filter((row) => new Date(row.occurred_at).getTime() >= since), { audience });
    const details = aggregateEventDetails(rows, { site });
    res.setHeader('content-type', 'application/json');
    return res.end(JSON.stringify({ success: true, data: { periodDays: days, ...details, quality, metrics: { ...details.metrics, totalRegistrations: details.metrics.registrationsCompleted } } }));
  }
  if (url.pathname.startsWith('/api/')) { res.setHeader('content-type', 'application/json'); return res.end('{}'); }
  if (url.pathname === '/' || url.pathname === '/admin/analytics') {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    const banner = '<div style="position:sticky;top:0;z-index:99;background:#7c2d12;color:#fff;padding:8px 16px;font:600 14px system-ui">PRÉVIA LOCAL — DADOS SINTÉTICOS (não são dados reais). Mesmo código do dashboard real.</div>';
    return res.end(renderAdminAnalytics().replace(/<body([^>]*)>/i, (m) => `${m}${banner}`));
  }
  const file = path.join(root, url.pathname);
  if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.setHeader('content-type', types[path.extname(file)] || 'application/octet-stream');
    return res.end(fs.readFileSync(file));
  }
  res.statusCode = 404;
  return res.end();
}).listen(port, '127.0.0.1', () => console.log(`Prévia do dashboard (dados sintéticos): http://127.0.0.1:${port}/`));
