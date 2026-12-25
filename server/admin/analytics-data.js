const { serviceRoleRequest } = require('./admin-auth');
const { getDashboardData } = require('./admin-data');
const { AUDIENCES, audienceIncludes, classifyAudience } = require('./analytics-exclusions');

const ANALYTICS_EVENT_SELECT = [
  'visitor_id',
  'session_id',
  'event_name',
  'occurred_at',
  'page_path',
  'referrer_host',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'device_type',
  'browser',
  'operating_system',
  'language',
  'screen_width',
  'screen_height',
  'duration_seconds',
  'scroll_percent',
  'event_data'
].join(',');

const percentage = (value, total) => total
  ? Number(((Number(value) / Number(total)) * 100).toFixed(1))
  : 0;

const classifyOrigin = (row) => {
  const source = `${row.utm_source || ''} ${row.referrer_host || ''}`.toLowerCase();
  if (/facebook|fb\b|meta/.test(source)) return 'Facebook';
  if (/instagram|ig\b/.test(source)) return 'Instagram';
  if (/linkedin/.test(source)) return 'LinkedIn';
  if (/google/.test(source)) return 'Google';
  if (/chatgpt|openai/.test(source)) return 'ChatGPT';
  if (!source.trim()) return 'Direto';
  return 'Outros';
};

const rowSite = (row) => (/^\/lancamento(\/|$)/.test(String(row.page_path || '')) ? 'launch' : 'official');
const kindOf = (row) => String(row.event_data?.kind || '');
// kinds que NÃO são CTA de navegação (vídeo e etapas do formulário usam o evento cta_click do banco com event_data.kind)
const isNavigationCta = (row) => row.event_name === 'cta_click' && !['video', 'form_attempt', 'form_error'].includes(kindOf(row));
const isCheckoutCta = (row) => String(row.event_data?.target || '').toLowerCase().includes('pay.kiwify.com.br')
  || String(row.event_data?.name || '') === 'CommercialCheckoutClick';

const classifyCta = (row) => {
  if (!isNavigationCta(row)) return null;
  const name = String(row.event_data?.name || '').toLowerCase();
  const target = String(row.event_data?.target || '').toLowerCase();
  const area = String(row.event_data?.area || '');
  if (isCheckoutCta(row)) return 'CTA Checkout e-book';
  if (area === 'menu') return 'Menu de navegação';
  if (area === 'planos') return 'CTA Planos';
  if (area === 'biblioteca') return 'CTA Biblioteca REROUTE';
  if (area === 'cabecalho') return target.includes('#cadastro-topo') ? 'CTA Cabeçalho (COMECE JÁ)' : 'Cabeçalho';
  if (area === 'rodape' || area === 'juridico_cabecalho') return 'Rodapé e links legais';
  if (name.includes('hero_teste_gratuito') || name.includes('quero testar gratuitamente')) return 'CTA Hero';
  if (name.includes('história') || name.includes('historia')) return 'CTA História';
  if (name.includes('como_funciona') || name.includes('veja como funciona')) return 'CTA Como Funciona';
  if (target === '#comecar' || target === '/#comecar' || name === 'começar') return 'CTA Final';
  if (target.includes('#cadastro-topo')) return 'CTA Cadastro';
  return null;
};

// CTA que leva ao cadastro: nomes antigos + qualquer destino #cadastro-topo (hero, COMECE JÁ, planos, final).
const isConversionCta = (row) => {
  if (!isNavigationCta(row)) return false;
  const name = String(row.event_data?.name || '').toLowerCase();
  const target = String(row.event_data?.target || '').toLowerCase();
  return target === '#comecar'
    || target === '/#comecar'
    || target.includes('#cadastro-topo')
    || name.includes('hero_teste_gratuito')
    || name.includes('quero testar gratuitamente')
    || name.includes('cadastre-se gratuitamente')
    || name.includes('experimentar gratuitamente');
};

const secondsBetween = (start, end) => Math.max(
  Math.round((new Date(end).getTime() - new Date(start).getTime()) / 1000),
  0
);

const buildJourneyDiagnosis = ({ visitors, registrations, eventVisitors }) => {
  const stages = [
    { value: visitors, message: 'Maior perda ocorre antes do clique no CTA.' },
    { value: eventVisitors.cta_click, message: 'Maior perda ocorre antes da abertura do formulário.' },
    { value: eventVisitors.form_open, message: 'Maior abandono ocorre durante o preenchimento do formulário.' },
    { value: eventVisitors.form_start, message: 'Boa taxa de abertura do formulário, mas baixa conclusão.' },
    { value: registrations, message: 'A jornada apresenta boa continuidade até a conclusão do cadastro.' }
  ];

  if (!visitors) return 'Ainda não há visitas suficientes para gerar um diagnóstico.';
  let weakestIndex = stages.length - 1;
  let weakestRetention = 1;
  for (let index = 0; index < stages.length - 1; index += 1) {
    const current = stages[index].value;
    const next = stages[index + 1].value;
    const retention = current ? next / current : 1;
    if (retention < weakestRetention) {
      weakestRetention = retention;
      weakestIndex = index;
    }
  }
  return stages[weakestIndex].message;
};

const SITE_LABELS = { launch: 'Site de lançamento (/lancamento)', official: 'Site oficial' };
const VALID_SITES = new Set(['all', 'launch', 'official']);
const brtDate = (value) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date(value));
const brtHour = (value) => Number(new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23'
}).format(new Date(value)));

// Remove page_views repetidos (mesma sessão e página em < 2 s: recarga dupla, script duplicado ou teste).
const dedupePageViews = (rows) => {
  const last = new Map();
  const kept = [];
  let removed = 0;
  for (const row of rows) {
    if (row.event_name === 'page_view') {
      const key = `${row.session_id}|${row.page_path}`;
      const time = new Date(row.occurred_at).getTime();
      if (last.has(key) && time - last.get(key) < 2000) { removed += 1; continue; }
      last.set(key, time);
    }
    kept.push(row);
  }
  return { rows: kept, removed };
};

const countBy = (rows, keyOf) => {
  const map = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (key == null) continue;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
};

const summarizeSite = (rows) => {
  const pageViews = rows.filter((row) => row.event_name === 'page_view');
  const visitors = new Set(pageViews.map((row) => row.visitor_id));
  const visitorsWith = (predicate) => new Set(rows.filter(predicate).map((row) => row.visitor_id)).size;
  const submitted = visitorsWith((row) => row.event_name === 'form_submit');
  return {
    visitors: visitors.size,
    pageViews: pageViews.length,
    sessions: new Set(pageViews.map((row) => row.session_id)).size,
    ctaIntentVisitors: visitorsWith(isConversionCta),
    intentRate: percentage(visitorsWith(isConversionCta), visitors.size),
    ctaClicks: rows.filter(isNavigationCta).length,
    checkoutClicks: rows.filter((row) => isNavigationCta(row) && isCheckoutCta(row)).length,
    formOpens: visitorsWith((row) => row.event_name === 'form_open'),
    formStarts: visitorsWith((row) => row.event_name === 'form_start'),
    formAttempts: visitorsWith((row) => kindOf(row) === 'form_attempt'),
    formSuccess: submitted,
    videoStarts: visitorsWith((row) => kindOf(row) === 'video' && row.event_data?.action === 'start'),
    conversionRate: percentage(submitted, visitors.size)
  };
};

const aggregateEventDetails = (allRows, { site = 'all' } = {}) => {
  const siteSummaries = ['launch', 'official'].map((key) => ({
    site: key,
    label: SITE_LABELS[key],
    ...summarizeSite(allRows.filter((row) => rowSite(row) === key))
  }));
  const rows = site === 'all' ? allRows : allRows.filter((row) => rowSite(row) === site);
  const pageViews = rows.filter((row) => row.event_name === 'page_view');
  const visitorIds = new Set(pageViews.map((row) => row.visitor_id));
  const journeyByVisitor = new Map();
  for (const row of [...rows].sort((left, right) => new Date(left.occurred_at) - new Date(right.occurred_at))) {
    const journey = journeyByVisitor.get(row.visitor_id) || {
      visited: false, sawCta: false, clickedCta: false, openedForm: false, startedForm: false, attemptedForm: false, submittedForm: false
    };
    if (row.event_name === 'page_view') {
      journey.visited = true;
      journey.sawCta = true;
    } else if (isConversionCta(row)) {
      journey.clickedCta = true;
    } else if (row.event_name === 'form_open') {
      journey.openedForm = true;
    } else if (row.event_name === 'form_start') {
      journey.startedForm = true;
    } else if (kindOf(row) === 'form_attempt') {
      journey.attemptedForm = true;
    } else if (row.event_name === 'form_submit') {
      journey.submittedForm = true;
    }
    journeyByVisitor.set(row.visitor_id, journey);
  }
  const journeys = [...journeyByVisitor.values()];
  const journeyCounts = {
    visitors: journeys.filter((journey) => journey.visited).length,
    sawCta: journeys.filter((journey) => journey.sawCta).length,
    clickedCta: journeys.filter((journey) => journey.clickedCta).length,
    openedForm: journeys.filter((journey) => journey.openedForm).length,
    startedForm: journeys.filter((journey) => journey.startedForm).length,
    attemptedForm: journeys.filter((journey) => journey.attemptedForm).length,
    submittedForm: journeys.filter((journey) => journey.submittedForm).length
  };

  const originNames = ['Facebook', 'Instagram', 'LinkedIn', 'Google', 'Direto', 'ChatGPT', 'Outros'];
  const origins = new Map(originNames.map((name) => [name, { visits: 0, registrations: 0 }]));
  for (const row of pageViews) origins.get(classifyOrigin(row)).visits += 1;
  for (const row of rows.filter((event) => event.event_name === 'form_submit')) {
    origins.get(classifyOrigin(row)).registrations += 1;
  }

  const hourlyVisitors = Array.from({ length: 24 }, (_, hour) => ({
    name: `${String(hour).padStart(2, '0')}h`,
    visitors: new Set()
  }));
  for (const row of pageViews) {
    const hour = brtHour(row.occurred_at);
    if (hourlyVisitors[hour]) hourlyVisitors[hour].visitors.add(row.visitor_id);
  }

  const visitsByVisitor = new Map();
  for (const row of pageViews) visitsByVisitor.set(row.visitor_id, (visitsByVisitor.get(row.visitor_id) || 0) + 1);
  const recurringVisitors = [...visitsByVisitor.values()].filter((visits) => visits > 1).length;
  const newVisitors = Math.max(visitorIds.size - recurringVisitors, 0);

  const scrollSteps = [
    { name: 'Hero', threshold: 0, visitors: new Set(pageViews.map((row) => row.visitor_id)) },
    { name: 'História do fundador', threshold: 25, visitors: new Set() },
    { name: 'Para quem é', threshold: 50, visitors: new Set() },
    { name: 'Como funciona', threshold: 75, visitors: new Set() },
    { name: 'CTA final', threshold: 90, visitors: new Set() }
  ];
  for (const row of rows.filter((event) => event.event_name === 'scroll_depth')) {
    for (const step of scrollSteps) {
      if (Number(row.scroll_percent) >= step.threshold) step.visitors.add(row.visitor_id);
    }
  }

  // Intenções comerciais (clique ≠ instalação, lead ou assinatura): cta_click com kind=commercial_intent.
  const intentRows = rows.filter((row) => row.event_name === 'cta_click' && kindOf(row) === 'commercial_intent');
  const INTENT_LABELS = { download: 'Download / experiência gratuita', trial: 'Experimentar grátis (72 h)', monthly: 'Plano mensal', annual: 'Plano anual' };
  const intentVisitors = (intent) => new Set(intentRows.filter((row) => row.event_data?.intent === intent).map((row) => row.visitor_id)).size;
  const commercialIntents = Object.keys(INTENT_LABELS).map((intent) => ({
    name: `${INTENT_LABELS[intent]} — cliques`,
    total: intentRows.filter((row) => row.event_data?.intent === intent).length,
    visitors: intentVisitors(intent)
  }));
  const commercialPositions = countBy(intentRows, (row) => `${INTENT_LABELS[row.event_data?.intent] || 'Intenção'} · ${row.event_data?.position || 'n/d'} · ${row.page_path || ''}`).slice(0, 25);
  const commercialDestinations = countBy(intentRows, (row) => {
    const destination = String(row.event_data?.destination || 'form');
    return destination === 'form' ? 'Formulário / página de planos (pré-lançamento)' : destination === 'android' ? 'Google Play' : destination === 'ios' ? 'App Store' : destination;
  });

  const ctaNames = [
    'CTA Hero', 'CTA Cabeçalho (COMECE JÁ)', 'CTA Planos', 'CTA Biblioteca REROUTE', 'CTA Cadastro',
    'CTA Checkout e-book', 'CTA História', 'CTA Como Funciona', 'CTA Final', 'Menu de navegação', 'Cabeçalho', 'Rodapé e links legais'
  ];
  const ctaClicks = new Map(ctaNames.map((name) => [name, 0]));
  for (const row of rows) {
    const name = classifyCta(row);
    if (name) ctaClicks.set(name, ctaClicks.get(name) + 1);
  }
  const ctaDetails = countBy(rows.filter(isNavigationCta), (row) => {
    const event = row.event_data || {};
    return `${event.name || 'cta'} · ${event.area || 'sem área'} · ${rowSite(row) === 'launch' ? 'lançamento' : 'oficial'}`;
  }).slice(0, 25);

  const sessionEvents = new Map();
  for (const row of rows) {
    if (!sessionEvents.has(row.session_id)) sessionEvents.set(row.session_id, []);
    sessionEvents.get(row.session_id).push(row);
  }
  const timeToOpen = [];
  const timeToSubmit = [];
  for (const events of sessionEvents.values()) {
    const ordered = events.sort((left, right) => new Date(left.occurred_at) - new Date(right.occurred_at));
    const pageView = ordered.find((row) => row.event_name === 'page_view');
    const formOpen = ordered.find((row) => row.event_name === 'form_open');
    const formSubmit = ordered.find((row) => row.event_name === 'form_submit');
    if (pageView && formOpen) timeToOpen.push(secondsBetween(pageView.occurred_at, formOpen.occurred_at));
    if (pageView && formSubmit) timeToSubmit.push(secondsBetween(pageView.occurred_at, formSubmit.occurred_at));
  }
  const durations = rows
    .filter((row) => row.event_name === 'page_duration' && Number.isFinite(Number(row.duration_seconds)))
    .map((row) => Number(row.duration_seconds));
  const average = (values) => values.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : 0;

  // Campanhas: UTM completa por visitas, visitantes e cadastros confirmados.
  const campaignMap = new Map();
  const campaignOf = (row) => `${row.utm_campaign || '(sem campanha)'} · ${row.utm_source || '-'} / ${row.utm_medium || '-'}`;
  for (const row of rows) {
    if (row.event_name !== 'page_view' && row.event_name !== 'form_submit') continue;
    const key = campaignOf(row);
    const entry = campaignMap.get(key) || { name: key, visits: 0, visitors: new Set(), registrations: 0 };
    if (row.event_name === 'page_view') { entry.visits += 1; entry.visitors.add(row.visitor_id); } else entry.registrations += 1;
    campaignMap.set(key, entry);
  }
  const campaigns = [...campaignMap.values()]
    .map((entry) => ({ name: entry.name, total: entry.visits, visits: entry.visits, visitors: entry.visitors.size, registrations: entry.registrations }))
    .sort((a, b) => b.visits - a.visits).slice(0, 20);

  // Desempenho por página: visitas, visitantes, sessões, tempo médio, rolagem >= 75%, cliques em CTA e cadastros concluídos.
  const pagesMap = new Map();
  const pageEntry = (path) => {
    if (!pagesMap.has(path)) pagesMap.set(path, { name: path, total: 0, visitors: new Set(), sessions: new Set(), durations: [], deepScroll: new Set(), cta: 0, registrations: 0 });
    return pagesMap.get(path);
  };
  for (const row of rows) {
    const entry = pageEntry(row.page_path);
    if (row.event_name === 'page_view') { entry.total += 1; entry.visitors.add(row.visitor_id); entry.sessions.add(row.session_id); }
    else if (row.event_name === 'page_duration' && Number.isFinite(Number(row.duration_seconds))) entry.durations.push(Number(row.duration_seconds));
    else if (row.event_name === 'scroll_depth' && Number(row.scroll_percent) >= 75) entry.deepScroll.add(row.session_id);
    else if (isNavigationCta(row)) entry.cta += 1;
    else if (row.event_name === 'form_submit') entry.registrations += 1;
  }
  const pages = [...pagesMap.values()].filter((entry) => entry.total > 0).map((entry) => ({
    name: entry.name,
    total: entry.total,
    visitors: entry.visitors.size,
    sessions: entry.sessions.size,
    averageSeconds: average(entry.durations),
    deepScrollRate: percentage(entry.deepScroll.size, entry.sessions.size),
    ctaClicks: entry.cta,
    registrations: entry.registrations
  })).sort((a, b) => b.total - a.total).slice(0, 25);

  const videoMap = new Map();
  for (const row of rows.filter((event) => kindOf(event) === 'video')) {
    const key = `${row.event_data.video || 'video'} · ${rowSite(row) === 'launch' ? 'lançamento' : 'oficial'}`;
    const entry = videoMap.get(key) || { name: key, start: new Set(), p25: new Set(), p50: new Set(), p75: new Set(), complete: new Set() };
    const bucket = { start: 'start', 25: 'p25', 50: 'p50', 75: 'p75', complete: 'complete' }[row.event_data.action];
    if (bucket) entry[bucket].add(row.visitor_id);
    videoMap.set(key, entry);
  }
  const videos = [...videoMap.values()].map((entry) => ({
    name: entry.name,
    total: entry.start.size,
    start: entry.start.size,
    p25: entry.p25.size,
    p50: entry.p50.size,
    p75: entry.p75.size,
    complete: entry.complete.size,
    retention50: percentage(entry.p50.size, entry.start.size),
    retention75: percentage(entry.p75.size, entry.start.size),
    completionRate: percentage(entry.complete.size, entry.start.size)
  })).sort((a, b) => b.start - a.start);

  const eventCount = (predicate) => rows.filter(predicate).length;
  const forms = [
    { name: 'Formulário aberto', value: eventCount((row) => row.event_name === 'form_open') },
    { name: 'Preenchimento iniciado', value: eventCount((row) => row.event_name === 'form_start') },
    { name: 'Envio tentado', value: eventCount((row) => kindOf(row) === 'form_attempt') },
    { name: 'Cadastro confirmado', value: eventCount((row) => row.event_name === 'form_submit') },
    { name: 'Erro no envio', value: eventCount((row) => kindOf(row) === 'form_error') },
    { name: 'Abandono', value: eventCount((row) => row.event_name === 'form_abandon') }
  ];

  const dailyMap = new Map();
  for (const row of rows) {
    const key = brtDate(row.occurred_at);
    const entry = dailyMap.get(key) || { metric_date: key, visits: 0, visitors: new Set(), form_opens: 0, form_starts: 0, form_abandons: 0, form_submits: 0 };
    if (row.event_name === 'page_view') { entry.visits += 1; entry.visitors.add(row.visitor_id); }
    if (row.event_name === 'form_open') entry.form_opens += 1;
    if (row.event_name === 'form_start') entry.form_starts += 1;
    if (row.event_name === 'form_abandon') entry.form_abandons += 1;
    if (row.event_name === 'form_submit') entry.form_submits += 1;
    dailyMap.set(key, entry);
  }
  const daily = [...dailyMap.values()].sort((a, b) => a.metric_date.localeCompare(b.metric_date))
    .map((entry) => ({ ...entry, unique_visitors: entry.visitors.size, visitors: undefined }));

  return {
    site,
    metrics: {
      visits: pageViews.length,
      sessions: new Set(pageViews.map((row) => row.session_id)).size,
      uniqueVisitors: journeyCounts.visitors,
      ctaIntentVisitors: journeyCounts.clickedCta,
      registrationsCompleted: journeyCounts.submittedForm,
      conversionRate: percentage(journeyCounts.submittedForm, journeyCounts.visitors)
    },
    funnel: [
      { name: 'Visitante único', value: journeyCounts.visitors },
      { name: 'Viu CTA', value: journeyCounts.sawCta },
      { name: 'Clicou no CTA (intenção)', value: journeyCounts.clickedCta },
      { name: 'Formulário aberto', value: journeyCounts.openedForm },
      { name: 'Preenchimento iniciado', value: journeyCounts.startedForm },
      { name: 'Envio tentado', value: journeyCounts.attemptedForm },
      { name: 'Cadastro concluído', value: journeyCounts.submittedForm }
    ],
    diagnosis: {
      visitors: journeyCounts.visitors,
      registrations: journeyCounts.submittedForm,
      conversionRate: percentage(journeyCounts.submittedForm, journeyCounts.visitors),
      message: buildJourneyDiagnosis({
        visitors: journeyCounts.visitors,
        registrations: journeyCounts.submittedForm,
        eventVisitors: {
          cta_click: journeyCounts.clickedCta,
          form_open: journeyCounts.openedForm,
          form_start: journeyCounts.startedForm,
          form_submit: journeyCounts.submittedForm
        }
      })
    },
    originConversion: originNames.map((name) => ({
      name,
      visits: origins.get(name).visits,
      registrations: origins.get(name).registrations,
      conversionRate: percentage(origins.get(name).registrations, origins.get(name).visits)
    })),
    hourlyVisitors: hourlyVisitors.map(({ name, visitors }) => ({ name, total: visitors.size })),
    visitorTypes: [
      { name: 'Novos visitantes', total: newVisitors, percentage: percentage(newVisitors, visitorIds.size) },
      { name: 'Visitantes recorrentes', total: recurringVisitors, percentage: percentage(recurringVisitors, visitorIds.size) }
    ],
    scrollJourney: scrollSteps.map(({ name, visitors }) => ({
      name,
      total: visitors.size,
      percentage: percentage(visitors.size, visitorIds.size)
    })),
    ctaClicks: ctaNames.map((name) => ({ name, total: ctaClicks.get(name) })).filter((row) => row.total > 0 || ['CTA Hero', 'CTA Cabeçalho (COMECE JÁ)', 'CTA Planos', 'CTA Biblioteca REROUTE'].includes(row.name)),
    ctaDetails,
    commercialIntents,
    commercialPositions,
    commercialDestinations,
    averageTimes: {
      page: average(durations),
      formOpen: average(timeToOpen),
      registration: average(timeToSubmit)
    },
    trafficSources: countBy(pageViews, (row) => row.utm_source || row.referrer_host || 'Direto').slice(0, 12),
    devices: countBy(pageViews, (row) => row.device_type),
    browsers: countBy(pageViews, (row) => row.browser).slice(0, 10),
    operatingSystems: countBy(pageViews, (row) => row.operating_system).slice(0, 10),
    topEvents: countBy(rows, (row) => row.event_name),
    daily,
    rates: [
      { name: 'Intenção: visitantes que clicaram em CTA de cadastro ÷ visitantes', value: percentage(journeyCounts.clickedCta, journeyCounts.visitors) },
      { name: 'Formulário visto ÷ visitantes', value: percentage(journeyCounts.openedForm, journeyCounts.visitors) },
      { name: 'Preenchimento iniciado ÷ formulário visto', value: percentage(journeyCounts.startedForm, journeyCounts.openedForm) },
      { name: 'Envio tentado ÷ preenchimento iniciado', value: percentage(journeyCounts.attemptedForm, journeyCounts.startedForm) },
      { name: 'Cadastro concluído ÷ envio tentado', value: percentage(journeyCounts.submittedForm, journeyCounts.attemptedForm) },
      { name: 'CONVERSÃO: cadastro concluído ÷ visitantes', value: percentage(journeyCounts.submittedForm, journeyCounts.visitors) },
      { name: 'Cadastro concluído ÷ intenção (CTA)', value: percentage(journeyCounts.submittedForm, journeyCounts.clickedCta) }
    ],
    sites: siteSummaries,
    campaigns,
    pages,
    videos,
    forms
  };
};

const CATEGORY_LABELS = { real: 'Visitantes reais', internal: 'Acessos internos', automated: 'Testes automatizados e robôs', indeterminate: 'Indeterminados' };

// Classifica TODOS os eventos (nada é apagado) e devolve só os da audiência pedida, já sem page_views duplicados.
const prepareRows = (rawRows, { audience = 'commercial' } = {}) => {
  const safeAudience = AUDIENCES.has(audience) ? audience : 'commercial';
  const ordered = [...rawRows].sort((left, right) => new Date(left.occurred_at) - new Date(right.occurred_at));
  const categories = new Map(Object.keys(CATEGORY_LABELS).map((key) => [key, { category: key, label: CATEGORY_LABELS[key], events: 0, pageViews: 0, visitors: new Set(), sessions: new Set() }]));
  const byRule = new Map();
  const kept = [];
  for (const row of ordered) {
    const verdict = classifyAudience(row);
    const entry = categories.get(verdict.category);
    entry.events += 1;
    if (row.event_name === 'page_view') entry.pageViews += 1;
    entry.visitors.add(row.visitor_id);
    entry.sessions.add(row.session_id);
    if (verdict.category !== 'real') {
      const rule = byRule.get(verdict.id) || { id: verdict.id, category: verdict.category, reason: verdict.reason, events: 0, pageViews: 0 };
      rule.events += 1;
      if (row.event_name === 'page_view') rule.pageViews += 1;
      byRule.set(verdict.id, rule);
    }
    if (audienceIncludes(safeAudience, verdict.category)) kept.push(row);
  }
  const { rows, removed } = dedupePageViews(kept);
  return {
    rows,
    quality: {
      audience: safeAudience,
      totalEventsRead: ordered.length,
      categories: [...categories.values()].map((entry) => ({
        category: entry.category, label: entry.label, events: entry.events, pageViews: entry.pageViews,
        visitors: entry.visitors.size, sessions: entry.sessions.size
      })),
      byRule: [...byRule.values()],
      duplicatePageViewsIgnored: removed
    }
  };
};

const getAnalyticsEventDetails = async (safeDays, fetchImpl, { site = 'all', audience = 'commercial' } = {}) => {
  const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString();
  const pageSize = 1000;
  const buildParams = (offset) => new URLSearchParams({
    select: ANALYTICS_EVENT_SELECT,
    occurred_at: `gte.${since}`,
    order: 'occurred_at.asc',
    limit: String(pageSize),
    offset: String(offset)
  });
  const fetchPage = async (offset, count = false) => {
    const response = await serviceRoleRequest(`/rest/v1/analytics_events?${buildParams(offset)}`, {
      method: 'GET',
      headers: count ? { Prefer: 'count=exact' } : {}
    }, fetchImpl);
    if (!response.ok) return null;
    const pageRows = await response.json();
    return {
      rows: Array.isArray(pageRows) ? pageRows : [],
      total: Number.parseInt(String(response.headers?.get?.('content-range') || '').split('/')[1], 10)
    };
  };

  const firstPage = await fetchPage(0, true);
  if (!firstPage) return null;
  const total = Number.isFinite(firstPage.total) ? firstPage.total : firstPage.rows.length;
  const offsets = [];
  for (let offset = pageSize; offset < total; offset += pageSize) offsets.push(offset);
  const remainingPages = await Promise.all(offsets.map((offset) => fetchPage(offset)));
  if (remainingPages.some((page) => !page)) return null;
  const rawRows = [firstPage, ...remainingPages].flatMap((page) => page.rows);
  const { rows, quality } = prepareRows(rawRows, { audience });
  return { ...aggregateEventDetails(rows, { site }), quality };
};

const getAnalyticsDashboard = async ({ days = 30, site = 'all', audience, includeExcluded = false } = {}, fetchImpl = fetch) => {
  const safeDays = [7, 30, 90, 365].includes(Number(days)) ? Number(days) : 30;
  const safeSite = VALID_SITES.has(site) ? site : 'all';
  const withExcluded = includeExcluded === true || includeExcluded === '1' || includeExcluded === 'true';
  const safeAudience = AUDIENCES.has(audience) ? audience : (withExcluded ? 'all' : 'commercial');
  try {
    const response = await serviceRoleRequest('/rest/v1/rpc/get_admin_analytics_dashboard', {
      method: 'POST',
      body: JSON.stringify({ p_days: safeDays })
    }, fetchImpl);
    if (!response.ok) return null;
    const dashboard = await response.json();
    const details = await getAnalyticsEventDetails(safeDays, fetchImpl, { site: safeSite, audience: safeAudience }).catch(() => null);
    const leadsData = await getDashboardData({ page: 1, pageSize: 25 }, fetchImpl).catch(() => null);
    const totalRegistrations = Number(leadsData?.metrics?.total) || 0;
    // Com os detalhes calculados em JS (exclusões, site e deduplicação) eles substituem os agregados brutos do RPC.
    return details ? {
      ...dashboard,
      ...details,
      metrics: { ...dashboard.metrics, ...details.metrics, totalRegistrations }
    } : {
      ...dashboard,
      metrics: { ...dashboard.metrics, totalRegistrations }
    };
  } catch {
    return null;
  }
};

const getRecentEvents = async ({ days = 7, limit = 20 } = {}, fetchImpl = fetch) => {
  const safeDays = [1, 7, 30].includes(Number(days)) ? Number(days) : 7;
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 20);
  const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString();
  const params = new URLSearchParams({
    select: 'visitor_id,event_name,occurred_at,device_type,referrer_host,utm_source,page_path',
    occurred_at: `gte.${since}`,
    order: 'occurred_at.desc',
    limit: String(safeLimit)
  });

  try {
    const response = await serviceRoleRequest(
      `/rest/v1/analytics_events?${params}`,
      { method: 'GET' },
      fetchImpl
    );
    if (!response.ok) return null;
    const rows = await response.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
};

const getExecutiveDashboard = async ({ recentDays = 7 } = {}, fetchImpl = fetch) => {
  const safeRecentDays = [1, 7, 30].includes(Number(recentDays)) ? Number(recentDays) : 7;
  const [analytics, leads, recentEvents] = await Promise.all([
    getAnalyticsDashboard({ days: 7 }, fetchImpl),
    getDashboardData({ page: 1, pageSize: 10 }, fetchImpl),
    getRecentEvents({ days: safeRecentDays, limit: 20 }, fetchImpl)
  ]);

  if (!analytics || !leads || !recentEvents) return null;

  const todayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const today = (analytics.daily || []).find((row) => row.metric_date === todayKey) || {};
  const uniqueToday = Number(today.unique_visitors) || 0;
  const registrationsToday = Number(leads.metrics?.today) || 0;

  return {
    metrics: {
      visitsToday: Number(today.visits) || 0,
      uniqueVisitorsToday: uniqueToday,
      registrationsToday,
      conversionToday: uniqueToday
        ? Number(((registrationsToday / uniqueToday) * 100).toFixed(2))
        : 0,
      visitsLast7Days: Number(analytics.metrics?.visits) || 0,
      registrationsLast7Days: Number(leads.metrics?.last7Days) || 0
    },
    lastRegistrationAt: leads.leads?.[0]?.created_at || null,
    lastEventAt: recentEvents[0]?.occurred_at || null,
    recentDays: safeRecentDays,
    recentEvents
  };
};

module.exports = { aggregateEventDetails, classifyCta, getAnalyticsDashboard, getExecutiveDashboard, getRecentEvents, isConversionCta, prepareRows };
