/*
 * Analytics próprio do REROUTE — coletor da versão de lançamento (/lancamento).
 *
 * Mesma tabela, mesma API e mesmo dashboard do Analytics existente (POST /api/analytics).
 * Diferenças em relação ao coletor oficial (src/scripts/analytics.js, que permanece intacto):
 *  - respeita as preferências de cookies: sem consentimento "accepted" NADA é enviado e nada é gravado
 *    (nem cookie, nem localStorage, nem sessionStorage); revogar apaga os identificadores;
 *  - instrumenta todas as páginas (inclusive jurídicas, /ebook, /caneta e /ebooks);
 *  - registra CTAs de cabeçalho/menu/planos/Biblioteca/rodapé/checkout, formulário (abertura, início,
 *    tentativa de envio, sucesso, erro) e vídeos (início, 25%, 50%, 75%, conclusão);
 *  - preserva os parâmetros UTM durante a navegação (sem enviar dados pessoais);
 *  - acesso interno: ?rr_internal=on marca o navegador (eventos levam internal=true e o dashboard os separa);
 *    opt-out legado e sessão admin não enviam nada; automação (navigator.webdriver) não envia.
 * Nomes de evento continuam os do banco (CHECK da tabela); os novos tipos usam event_data.kind.
 */
(() => {
  'use strict';
  if (window.__rerouteAnalyticsLaunch) return;
  const noAnalyticsPage = document.documentElement.hasAttribute('data-rr-no-analytics');
  window.__rerouteAnalyticsLaunch = true;

  const ENDPOINT = '/api/analytics';
  const VISITOR_KEY = 'reroute_analytics_visitor';
  const SESSION_KEY = 'reroute_analytics_session';
  const ACQUISITION_KEY = 'reroute_analytics_acquisition';
  const OPT_OUT_KEY = 'reroute_analytics_opt_out';
  const INTERNAL_KEY = 'reroute_analytics_internal';
  const DEBUG_KEY = 'reroute_analytics_debug';
  const CONSENT_KEY = 'reroute_marketing_consent';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const UUID_PATTERN = /^[0-9a-f-]{36}$/i;
  const COLLECTOR = 'launch-v2';
  const pageStartedAt = Date.now();
  const sentScroll = new Set();
  const videoState = new WeakMap();

  let active = false;
  let starting = false;
  let visitorId = '';
  let sessionId = '';
  let acquisition = null;
  let formStarted = false;
  let formSubmitted = false;
  let durationSent = false;
  let formObserved = false;

  /* ---------- armazenamento (somente após consentimento) ---------- */
  const readStorage = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
  const writeStorage = (storage, key, value) => { try { storage.setItem(key, value); } catch { /* nunca interferir na página */ } };
  const removeStorage = (storage, key) => { try { storage.removeItem(key); } catch { /* idem */ } };
  const readCookie = (key) => document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${key}=`))?.slice(key.length + 1);
  const secure = () => (location.protocol === 'https:' ? '; Secure' : '');
  const setCookie = (key, value, maxAge) => { document.cookie = `${key}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure()}`; };

  const createId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.floor(Math.random() * 16);
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  };

  const getOrCreateId = (storage, key) => {
    const existing = readStorage(storage, key) || readCookie(key);
    if (existing && UUID_PATTERN.test(existing)) return existing;
    const generated = createId();
    writeStorage(storage, key, generated);
    return generated;
  };

  /* ---------- consentimento ---------- */
  const getConsentStatus = () => {
    try {
      if (window.REROUTE_MARKETING?.getConsent) return window.REROUTE_MARKETING.getConsent()?.status || null;
      return JSON.parse(readStorage(window.localStorage, CONSENT_KEY) || 'null')?.status || null;
    } catch { return null; }
  };

  /* ---------- acessos internos e testes ---------- */
  // Marcar este navegador como INTERNO (equipe): os eventos continuam sendo registrados (com consentimento),
  // mas levam event_data.internal=true e o dashboard os separa das métricas comerciais. Reversível a qualquer momento.
  const isInternal = () => readCookie(INTERNAL_KEY) === 'true' || readStorage(window.localStorage, INTERNAL_KEY) === 'true';
  const setInternal = (on) => {
    if (on) {
      writeStorage(window.localStorage, INTERNAL_KEY, 'true');
      setCookie(INTERNAL_KEY, 'true', 31536000);
    } else {
      removeStorage(window.localStorage, INTERNAL_KEY);
      setCookie(INTERNAL_KEY, '', 0);
    }
  };
  const handleInternalParam = () => {
    // ?rr_internal=on marca; ?rr_internal=off desmarca. O parâmetro é removido da URL.
    let params;
    try { params = new URLSearchParams(location.search); } catch { return; }
    const flag = params.get('rr_internal');
    if (flag !== 'on' && flag !== 'off') return;
    setInternal(flag === 'on');
    params.delete('rr_internal');
    const query = params.toString();
    try { history.replaceState(history.state, '', location.pathname + (query ? `?${query}` : '') + location.hash); } catch { /* ignore */ }
  };

  const hasOptOut = () => readCookie(OPT_OUT_KEY) === 'true' || readStorage(window.localStorage, OPT_OUT_KEY) === 'true';
  const isAutomation = () => navigator.webdriver === true;
  const isProductionHost = () => /(^|\.)reroute\.com\.br$/i.test(location.hostname) || readStorage(window.localStorage, DEBUG_KEY) === '1';

  const hasAdminSession = async () => {
    try {
      const response = await fetch('/api/admin/session', { credentials: 'same-origin', cache: 'no-store' });
      return response.ok;
    } catch { return false; }
  };

  /* ---------- contexto do dispositivo ---------- */
  const detectBrowser = () => {
    const ua = navigator.userAgent;
    if (/Edg\//.test(ua)) return 'Edge';
    if (/OPR\//.test(ua)) return 'Opera';
    if (/Firefox\//.test(ua)) return 'Firefox';
    if (/Chrome\//.test(ua)) return 'Chrome';
    if (/Safari\//.test(ua)) return 'Safari';
    return 'Other';
  };
  const detectOperatingSystem = () => {
    const ua = navigator.userAgent;
    if (/Windows NT/.test(ua)) return 'Windows';
    if (/Android/.test(ua)) return 'Android';
    if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
    if (/Mac OS X/.test(ua)) return 'macOS';
    if (/Linux/.test(ua)) return 'Linux';
    return 'Other';
  };
  const detectDevice = () => {
    const width = Math.max(window.innerWidth || 0, 1);
    if (/Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) || width < 768) return 'mobile';
    if (/iPad|Tablet/i.test(navigator.userAgent) || width < 1100) return 'tablet';
    return 'desktop';
  };

  /* ---------- página e aquisição (UTM) ---------- */
  const pagePath = () => {
    let p = location.pathname || '/';
    p = p.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p || '/';
  };
  const site = () => (/^\/lancamento(\/|$)/.test(location.pathname) ? 'launch' : 'official');

  // UTM é metadado de campanha: descarta valores que pareçam dado pessoal (e-mail, telefone, texto longo).
  const cleanUtm = (value, max) => {
    const text = String(value || '').trim().slice(0, max);
    if (!text || /@/.test(text) || /\d{8,}/.test(text) || /[<>"'`]/.test(text)) return '';
    return text;
  };
  const UTM_LIMITS = { utm_source: 100, utm_medium: 100, utm_campaign: 150, utm_content: 150, utm_term: 150 };
  const utmFromUrl = () => {
    const found = {};
    let params;
    try { params = new URLSearchParams(location.search); } catch { return found; }
    for (const key of UTM_KEYS) {
      const value = cleanUtm(params.get(key), UTM_LIMITS[key]);
      if (value) found[key] = value;
    }
    return found;
  };

  const getAcquisition = () => {
    const fresh = utmFromUrl();
    const hasFresh = Object.keys(fresh).length > 0;
    const saved = readStorage(window.sessionStorage, ACQUISITION_KEY);
    if (saved && !hasFresh) {
      try { return JSON.parse(saved); } catch { /* recria abaixo */ }
    }
    let referrerHost = '';
    try { referrerHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch { referrerHost = ''; }
    if (saved && hasFresh) {
      try { referrerHost = JSON.parse(saved).referrerHost || referrerHost; } catch { /* ignore */ }
    }
    if (referrerHost === location.hostname) referrerHost = '';
    const value = {
      referrerHost,
      utmSource: fresh.utm_source || '',
      utmMedium: fresh.utm_medium || '',
      utmCampaign: fresh.utm_campaign || '',
      utmContent: fresh.utm_content || '',
      utmTerm: fresh.utm_term || ''
    };
    writeStorage(window.sessionStorage, ACQUISITION_KEY, JSON.stringify(value));
    return value;
  };

  /* ---------- envio ---------- */
  const buildPayload = (eventName, details = {}) => ({
    visitorId,
    sessionId,
    eventName,
    pagePath: pagePath(),
    ...acquisition,
    deviceType: detectDevice(),
    browser: detectBrowser(),
    operatingSystem: detectOperatingSystem(),
    language: navigator.language || document.documentElement.lang || 'unknown',
    screenWidth: Math.max(window.screen?.width || window.innerWidth || 1, 1),
    screenHeight: Math.max(window.screen?.height || window.innerHeight || 1, 1),
    durationSeconds: details.durationSeconds ?? null,
    scrollPercent: details.scrollPercent ?? null,
    eventData: { site: site(), collector: COLLECTOR, ...(isInternal() ? { internal: true } : {}), ...(details.eventData || {}) },
    occurredAt: new Date().toISOString()
  });

  const send = (eventName, details = {}, { beacon = false } = {}) => {
    if (!active) return;
    const body = JSON.stringify(buildPayload(eventName, details));
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
      return;
    }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'same-origin'
    }).catch(() => {});
  };

  /* ---------- CTAs ---------- */
  const CTA_SELECTOR = [
    'a.btn', 'button.btn', '[data-commercial-intent]', '.nav-links a', '[data-demo-open]', '[data-demo-cta]', '.footer-links a',
    '.rr-nav a', '.rr-cta-sec', '.rr-plan__btn', '[data-analytics-name]',
    '.rr-biblioteca a', 'footer a', '.rr-legal-footer a', '.rr-legal-back',
    'a[href*="pay.kiwify.com.br"]', '[data-library-watch]'
  ].join(',');

  const ctaArea = (el) => {
    if (el.closest('.rr-legal-header')) return 'juridico_cabecalho';
    if (el.closest('.rr-nav__actions, .rr-nav__brand, .rr-nav__app')) return 'cabecalho';
    if (el.closest('.rr-nav__links')) return 'menu';
    if (el.closest('.rr-nav, header')) return 'cabecalho';
    if (el.closest('.rr-plan, .rr-plans, [class*="plan-card"]')) return 'planos';
    if (el.closest('.rr-biblioteca')) return 'biblioteca';
    if (el.closest('footer, .rr-legal-footer')) return 'rodape';
    if (el.closest('.official-hero')) return 'hero';
    if (el.closest('#cadastro-topo, .waitlist, #waitlistForm')) return 'formulario';
    return 'conteudo';
  };

  const cleanTarget = (el) => {
    const raw = el.getAttribute('href');
    if (!raw) return String(el.id || el.dataset.analyticsName || '').slice(0, 200);
    try {
      const url = new URL(raw, location.href);
      // nunca envia query string (pode conter UTM, ids ou dados pessoais)
      if (url.origin === location.origin) return (url.pathname + url.hash).slice(0, 200);
      return (url.host + url.pathname).slice(0, 200);
    } catch { return ''; }
  };

  const ctaName = (el) => (
    el.getAttribute('data-analytics-name') || el.getAttribute('aria-label') || el.textContent || 'cta'
  ).trim().replace(/\s+/g, ' ').slice(0, 120);

  /* ---------- decoração de links internos com UTM (sem dado pessoal) ---------- */
  const decorateLink = (link) => {
    const utm = utmFromUrl();
    if (!Object.keys(utm).length) return;
    let url;
    try { url = new URL(link.getAttribute('href') || '', location.href); } catch { return; }
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash && !url.search)) return;
    if (url.pathname.startsWith('/api/') || /\.(pdf|png|jpe?g|webp|svg|mp4|vtt|zip)$/i.test(url.pathname)) return;
    let changed = false;
    for (const [key, value] of Object.entries(utm)) {
      if (!url.searchParams.has(key)) { url.searchParams.set(key, value); changed = true; }
    }
    if (changed) link.setAttribute('href', url.pathname + url.search + url.hash);
  };

  const onClick = (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href]');
    if (link) decorateLink(link);
    if (!active) return;
    const cta = event.target.closest(CTA_SELECTOR);
    if (!cta || cta.closest('[data-cookie-accept],[data-cookie-reject],.cookie-consent')) return;
    const intent = cta.getAttribute('data-commercial-intent');
    if (intent) {
      // Intenção comercial: clique NÃO é instalação, lead nem assinatura. target = destino de pré-lançamento (classificação histórica);
      // destination = para onde o clique realmente levou (form, android, ios).
      const origin = cta.getAttribute('data-commercial-origin');
      send('cta_click', { eventData: {
        kind: 'commercial_intent', name: ctaName(cta), target: origin !== null ? origin.slice(0, 200) : cleanTarget(cta), area: ctaArea(cta),
        intent, position: String(cta.getAttribute('data-commercial-position') || '').slice(0, 40),
        destination: String(cta.getAttribute('data-commercial-destination') || 'form').slice(0, 20),
        mode: window.REROUTE_COMMERCIAL ? window.REROUTE_COMMERCIAL.mode() : 'prelaunch'
      } });
      return;
    }
    send('cta_click', { eventData: { kind: 'cta', name: ctaName(cta), target: cleanTarget(cta), area: ctaArea(cta) } });
  };

  /* ---------- formulário ---------- */
  const watchForm = () => {
    const form = document.getElementById('waitlistForm');
    if (!form || formObserved) return;
    formObserved = true;
    const markOpen = () => send('form_open', { eventData: { form: 'waitlist' } });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) { markOpen(); observer.disconnect(); }
      }, { threshold: 0.35 });
      observer.observe(form);
    } else markOpen();
    form.addEventListener('input', (event) => {
      if (formStarted || !(event.target instanceof HTMLInputElement) || !event.target.value.trim()) return;
      formStarted = true;
      send('form_start', { eventData: { form: 'waitlist' } });
    });
  };

  /* ---------- vídeos ---------- */
  const isDecorativeVideo = (video) => video.loop || video.hasAttribute('loop') || (video.muted && video.hasAttribute('autoplay'));
  const videoId = (video) => {
    const explicit = video.dataset?.analyticsName || video.closest('[data-analytics-name]')?.dataset.analyticsName;
    if (explicit) return explicit.slice(0, 80);
    const holder = video.closest('[id]');
    if (holder?.id) return holder.id.slice(0, 80);
    if (video.id) return video.id.slice(0, 80);
    const src = String(video.currentSrc || video.getAttribute('src') || '').split(/[?#]/)[0];
    return (src.split('/').pop() || 'video').replace(/\.[a-z0-9]+$/i, '').slice(0, 80);
  };
  const stateFor = (video) => {
    let state = videoState.get(video);
    if (!state) { state = { sent: new Set(), played: 0, eligible: 0 }; videoState.set(video, state); }
    return state;
  };
  const sendVideo = (video, action, percent) => {
    const state = stateFor(video);
    if (state.sent.has(action)) return;
    state.sent.add(action);
    send('cta_click', { eventData: { kind: 'video', name: `video_${action}`, video: videoId(video), action, percent, area: ctaArea(video) } });
  };
  const onVideoProgress = (video) => {
    if (!active || isDecorativeVideo(video) || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const state = stateFor(video);
    let played = 0;
    for (let i = 0; i < video.played.length; i += 1) played += video.played.end(i) - video.played.start(i);
    state.eligible += Math.max(played - state.played, 0);
    state.played = played;
    const pct = (state.eligible / video.duration) * 100;
    for (const mark of [25, 50, 75]) if (pct >= mark) sendVideo(video, String(mark), mark);
    if (video.ended && pct >= 95) sendVideo(video, 'complete', 100);
  };
  const onMedia = (event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !active || isDecorativeVideo(video)) return;
    if (event.type === 'playing') sendVideo(video, 'start', 0);
    else onVideoProgress(video);
  };

  /* ---------- ciclo de vida ---------- */
  const sendDuration = () => {
    if (!active || durationSent) return;
    durationSent = true;
    send('page_duration', { durationSeconds: Math.min(Math.round((Date.now() - pageStartedAt) / 1000), 86400) }, { beacon: true });
  };
  const onPageHide = () => {
    sendDuration();
    if (formStarted && !formSubmitted) { send('form_abandon', { eventData: { form: 'waitlist' } }, { beacon: true }); formStarted = false; }
  };
  const trackScroll = () => {
    if (!active) return;
    const height = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const percent = Math.min(Math.round((window.scrollY / height) * 100), 100);
    for (const mark of [25, 50, 75, 90, 100]) {
      if (percent >= mark && !sentScroll.has(mark)) { sentScroll.add(mark); send('scroll_depth', { scrollPercent: mark }); }
    }
  };

  const clearIdentifiers = () => {
    removeStorage(window.localStorage, VISITOR_KEY);
    removeStorage(window.sessionStorage, SESSION_KEY);
    removeStorage(window.sessionStorage, ACQUISITION_KEY);
    setCookie(VISITOR_KEY, '', 0);
  };

  const activate = async () => {
    if (active || starting) return;
    starting = true;
    try {
      if (noAnalyticsPage || hasOptOut() || isAutomation() || !isProductionHost() || await hasAdminSession()) return;
      if (getConsentStatus() !== 'accepted') return; // consentimento pode ter sido revogado durante a checagem
      visitorId = getOrCreateId(window.localStorage, VISITOR_KEY);
      sessionId = getOrCreateId(window.sessionStorage, SESSION_KEY);
      setCookie(VISITOR_KEY, visitorId, 31536000);
      acquisition = getAcquisition();
      active = true;
      send('page_view');
      watchForm();
      trackScroll();
    } finally {
      starting = false;
    }
  };

  const deactivate = () => {
    if (!active) return;
    active = false;
    clearIdentifiers();
  };

  const evaluate = () => {
    const status = getConsentStatus();
    if (status === 'accepted') void activate();
    else if (active) deactivate();
  };

  handleInternalParam();
  document.addEventListener('click', onClick, true);
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-cookie-accept],[data-cookie-reject]')) window.setTimeout(evaluate, 60);
  });
  for (const type of ['playing', 'timeupdate', 'ended']) document.addEventListener(type, onMedia, true);
  window.addEventListener('scroll', trackScroll, { passive: true });
  window.addEventListener('pagehide', onPageHide);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sendDuration(); });
  window.addEventListener('storage', (event) => { if (event.key === CONSENT_KEY) evaluate(); });
  window.addEventListener('reroute:formattempt', () => send('cta_click', { eventData: { kind: 'form_attempt', form: 'waitlist' } }));
  window.addEventListener('reroute:formerror', () => send('cta_click', { eventData: { kind: 'form_error', form: 'waitlist' } }));
  window.addEventListener('reroute:formsubmit', () => {
    formSubmitted = true;
    send('form_submit', { eventData: { form: 'waitlist', stage: 'success' } });
  });
  window.addEventListener('reroute:consentchange', evaluate);

  // O banner de consentimento carrega depois (defer): avalia quando a página terminar de montar.
  if (document.readyState === 'complete') evaluate();
  else window.addEventListener('load', evaluate, { once: true });
  window.REROUTE_ANALYTICS = Object.freeze({ evaluate, isActive: () => active, isInternal, setInternal });
})();
