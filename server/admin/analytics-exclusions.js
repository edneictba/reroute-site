'use strict';
/*
 * Classificação REVERSÍVEL de audiência das métricas comerciais.
 *
 * Nenhum dado é apagado do banco: cada evento é classificado na LEITURA do dashboard em uma de quatro categorias:
 *   - internal      acesso da equipe, marcado pelo próprio navegador (event_data.internal) ou listado em
 *                   ANALYTICS_EXCLUDED_VISITOR_IDS (variável de ambiente que só o proprietário configura);
 *   - automated     testes automatizados e robôs: event_data.test, ou impressão digital inequívoca de automação
 *                   dentro da janela em que o problema ocorreu (22–25/12/2026);
 *   - indeterminate sem user-agent (páginas comerciais antigas) ou sinais ambíguos — FICAM VISÍVEIS, identificados à parte;
 *   - real          todo o resto.
 * Resolução de tela NUNCA classifica alguém como interno. Telas só entram em regras de automação quando a combinação
 * é impossível para um visitante real (ex.: monitor de 800x600 ou "tela" de 390 px em Windows).
 * Dashboard: audience=commercial (padrão; real + indeterminado), all, real, internal, automated, indeterminate.
 */

const BRT_DAY = (isoDate, endOfDay = false) => new Date(`${isoDate}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}-03:00`).getTime();
const WINDOW = { from: BRT_DAY('2026-12-23'), to: BRT_DAY('2026-12-25', true) };
// Testes headless começaram em 22/12 (93 eventos confirmados, nenhum com referrer/UTM/cadastro): janela própria 22–25/12.
const HEADLESS_WINDOW = { from: BRT_DAY('2026-12-22'), to: BRT_DAY('2026-12-25', true) };
const screenIs = (row, list) => list.some(([width, height]) => row.screen_width === width && row.screen_height === height);

const RULES = [
  {
    id: 'automation-headless-windows', category: 'automated', ...HEADLESS_WINDOW,
    reason: 'Teste automatizado (Chrome headless em Windows; telas 800x600, 390x844, 390x800, 320x600, 320x800)',
    match: (row) => row.operating_system === 'Windows' && row.browser === 'Chrome'
      && screenIs(row, [[800, 600], [390, 844], [390, 800], [320, 600], [320, 800]])
  },
  {
    id: 'automation-robots', category: 'automated', ...HEADLESS_WINDOW, // 22/12 incluído: 2 eventos Android en-US 412x732 às 21:00:00 BRT (agendador)
    reason: 'Robô/verificador (tela 1024x10000; Chrome 800x600 em Linux/Other; Android en-US 412x732)',
    match: (row) => (row.screen_width === 1024 && row.screen_height === 10000)
      || (['Linux', 'Other'].includes(row.operating_system) && row.browser === 'Chrome' && screenIs(row, [[800, 600]]))
      || (row.operating_system === 'Android' && row.language === 'en-US' && screenIs(row, [[412, 732]]))
  },
  {
    id: 'ambiguous-1920x1080-en-us', category: 'indeterminate', ...WINDOW,
    reason: 'Sinal ambíguo (Chrome 1920x1080 em en-US/Linux): pode ser robô ou visitante real',
    match: (row) => row.browser === 'Chrome' && screenIs(row, [[1920, 1080]])
      && (row.language === 'en-US' || ['Linux', 'Other'].includes(row.operating_system))
  },
  {
    id: 'legacy-no-user-agent', category: 'indeterminate',
    reason: 'Sem user-agent (páginas comerciais antigas): pode ser interno ou real',
    match: (row) => row.browser === 'Unknown' && row.operating_system === 'Unknown'
  }
];

const configuredVisitors = () => new Set(
  String(process.env.ANALYTICS_EXCLUDED_VISITOR_IDS || '')
    .split(',').map((value) => value.trim().toLowerCase()).filter((value) => /^[0-9a-f-]{36}$/.test(value))
);

const classifyAudience = (row, visitors = configuredVisitors()) => {
  if (row.event_data?.internal === true) return { category: 'internal', id: 'flag-internal', reason: 'Navegador marcado como interno (acesso interno)' };
  if (visitors.has(String(row.visitor_id || '').toLowerCase())) {
    return { category: 'internal', id: 'env-internal-visitors', reason: 'Visitante interno (ANALYTICS_EXCLUDED_VISITOR_IDS)' };
  }
  if (row.event_data?.test === true) return { category: 'automated', id: 'flag-test', reason: 'Evento marcado como teste pelo coletor' };
  const time = new Date(row.occurred_at).getTime();
  for (const rule of RULES) {
    if (rule.from != null && (time < rule.from || time > rule.to)) continue;
    if (rule.match(row)) return { category: rule.category, id: rule.id, reason: rule.reason };
  }
  return { category: 'real', id: 'real', reason: 'Visitante real' };
};

const AUDIENCES = new Set(['commercial', 'all', 'real', 'internal', 'automated', 'indeterminate']);
const audienceIncludes = (audience, category) => audience === 'all'
  || (audience === 'commercial' ? category === 'real' || category === 'indeterminate' : audience === category);

module.exports = { RULES, AUDIENCES, classifyAudience, audienceIncludes };
